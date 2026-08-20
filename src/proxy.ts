import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

export const { auth: default_ } = NextAuth(authConfig);
export default default_;

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
