import { redirect } from "next/navigation";

export default function Home() {
  // 메인 페이지 접속 시 스튜디오로 리다이렉트
  redirect("/builder");
}
