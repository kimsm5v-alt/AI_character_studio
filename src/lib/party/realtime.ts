/**
 * Supabase Realtime 헬퍼 (파티챗용)
 * Supabase가 없을 경우 폴링 방식으로 폴백
 */

import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import type { PartyMessage } from "./types";

// 메시지 콜백 타입
type MessageCallback = (message: PartyMessage) => void;

// 구독 관리
const subscriptions = new Map<string, { unsubscribe: () => void }>();
const pollingIntervals = new Map<string, NodeJS.Timeout>();
const messageCallbacks = new Map<string, Set<MessageCallback>>();

/**
 * 방 메시지 구독
 */
export function subscribeToRoom(
  roomId: string,
  onMessage: MessageCallback
): () => void {
  // 콜백 등록
  if (!messageCallbacks.has(roomId)) {
    messageCallbacks.set(roomId, new Set());
  }
  messageCallbacks.get(roomId)!.add(onMessage);

  // Supabase Realtime 사용
  if (isSupabaseConfigured()) {
    if (!subscriptions.has(roomId)) {
      const channel = supabase
        .channel(`party-room-${roomId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "party_messages",
            filter: `room_id=eq.${roomId}`,
          },
          (payload) => {
            const message = payload.new as PartyMessage;
            const callbacks = messageCallbacks.get(roomId);
            callbacks?.forEach((cb) => cb(message));
          }
        )
        .subscribe();

      subscriptions.set(roomId, {
        unsubscribe: () => {
          supabase.removeChannel(channel);
        },
      });
    }
  } else {
    // 폴링 폴백 (개발용)
    if (!pollingIntervals.has(roomId)) {
      let lastMessageCount = 0;

      const interval = setInterval(async () => {
        try {
          const response = await fetch(`/api/party/rooms/${roomId}/messages`);
          if (response.ok) {
            const messages: PartyMessage[] = await response.json();

            // 새 메시지만 콜백 호출
            if (messages.length > lastMessageCount) {
              const newMessages = messages.slice(lastMessageCount);
              const callbacks = messageCallbacks.get(roomId);
              newMessages.forEach((msg) => {
                callbacks?.forEach((cb) => cb(msg));
              });
              lastMessageCount = messages.length;
            }
          }
        } catch (error) {
          console.error("[Realtime] Polling error:", error);
        }
      }, 1000); // 1초마다 폴링

      pollingIntervals.set(roomId, interval);
    }
  }

  // 구독 해제 함수 반환
  return () => {
    const callbacks = messageCallbacks.get(roomId);
    callbacks?.delete(onMessage);

    // 모든 콜백이 제거되면 구독도 해제
    if (callbacks?.size === 0) {
      if (isSupabaseConfigured()) {
        subscriptions.get(roomId)?.unsubscribe();
        subscriptions.delete(roomId);
      } else {
        const interval = pollingIntervals.get(roomId);
        if (interval) {
          clearInterval(interval);
          pollingIntervals.delete(roomId);
        }
      }
      messageCallbacks.delete(roomId);
    }
  };
}

/**
 * 메시지 전송
 */
export async function sendMessage(
  roomId: string,
  senderId: string,
  senderName: string,
  content: string,
  type: "USER" | "AI" | "SYSTEM" = "USER",
  metadata?: Record<string, unknown>
): Promise<PartyMessage | null> {
  try {
    const response = await fetch(`/api/party/rooms/${roomId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sender_id: senderId,
        sender_name: senderName,
        content,
        type,
        metadata,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to send message");
    }

    return await response.json();
  } catch (error) {
    console.error("[Realtime] Send message error:", error);
    return null;
  }
}

/**
 * 참가자 상태 구독 (온라인/오프라인)
 */
export function subscribeToParticipants(
  roomId: string,
  onUpdate: (participants: { id: string; name: string; is_online: boolean }[]) => void
): () => void {
  if (isSupabaseConfigured()) {
    const channel = supabase
      .channel(`party-presence-${roomId}`)
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const participants = Object.values(state).flat().map((p: unknown) => {
          const presence = p as { id: string; name: string };
          return {
            id: presence.id,
            name: presence.name,
            is_online: true,
          };
        });
        onUpdate(participants);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }

  // 폴링 폴백
  const interval = setInterval(async () => {
    try {
      const response = await fetch(`/api/party/rooms/${roomId}/participants`);
      if (response.ok) {
        const participants = await response.json();
        onUpdate(participants);
      }
    } catch (error) {
      console.error("[Realtime] Participants polling error:", error);
    }
  }, 3000);

  return () => clearInterval(interval);
}

/**
 * 통계 구독
 */
export function subscribeToStats(
  roomId: string,
  onUpdate: (stats: { current_progress: number; [key: string]: unknown }) => void
): () => void {
  if (isSupabaseConfigured()) {
    const channel = supabase
      .channel(`party-stats-${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "party_stats",
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          onUpdate(payload.new as { current_progress: number });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }

  // 폴링 폴백
  const interval = setInterval(async () => {
    try {
      const response = await fetch(`/api/party/rooms/${roomId}/stats`);
      if (response.ok) {
        const stats = await response.json();
        onUpdate(stats);
      }
    } catch (error) {
      console.error("[Realtime] Stats polling error:", error);
    }
  }, 2000);

  return () => clearInterval(interval);
}
