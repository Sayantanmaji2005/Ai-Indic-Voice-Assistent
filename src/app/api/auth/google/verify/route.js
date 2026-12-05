import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/server-auth";
export async function POST(req) {
    try {
        const body = await req.json();
        const { credential, accessToken } = body;
        let userProfile = null;
        // Option A: Token from Google OAuth2 Access Token
        if (accessToken) {
            const googleRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            });
            if (googleRes.ok) {
                const data = await googleRes.json();
                userProfile = {
                    id: data.sub,
                    name: data.name || data.given_name || "Google User",
                    email: data.email,
                    avatar: data.picture || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80",
                    provider: "google",
                    locale: data.locale || "en-IN",
                    joinedAt: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }),
                };
            }
        }
        // Option B: Verify the Google ID token with Google's tokeninfo endpoint.
        if (!userProfile && credential) {
            const tokenInfoUrl = new URL("https://oauth2.googleapis.com/tokeninfo");
            tokenInfoUrl.searchParams.set("id_token", credential);
            const googleRes = await fetch(tokenInfoUrl, { cache: "no-store" });
            const data = googleRes.ok ? await googleRes.json() : null;
            const expectedClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
            const validIssuer = data?.iss === "accounts.google.com" || data?.iss === "https://accounts.google.com";
            const validAudience = expectedClientId && data?.aud === expectedClientId;
            const validExpiry = Number(data?.exp) > Math.floor(Date.now() / 1000);

            if (validIssuer && validAudience && validExpiry && data?.email_verified === "true" && data?.sub && data?.email) {
                userProfile = {
                    id: data.sub,
                    name: data.name || data.given_name || "Google User",
                    email: data.email,
                    avatar: data.picture || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80",
                    provider: "google",
                    locale: data.locale || "en-IN",
                    joinedAt: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }),
                };
            }
        }
        if (!userProfile) {
            return NextResponse.json({ error: "Invalid Google credential or access token" }, { status: 400 });
        }
        const response = NextResponse.json({ success: true, user: userProfile });
        setSessionCookie(response, userProfile);
        return response;
    }
    catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to verify Google login" }, { status: 500 });
    }
}
