import { NextRequest, NextResponse } from "next/server";
import { getAllProjectIds } from "../../../data/projects";
import { getAllBlogSlugs } from "../../../data/posts";
import { getAllArtifactIds } from "../../../data/artifacts";

export const dynamic = "force-dynamic";

const ALLOWED_HOSTS = new Set(["ahlulfirdaus.com", "www.ahlulfirdaus.com"]);
const MIN_PING_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes throttle
let lastPingTimestamp = 0;

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate caller (Fail-closed: require CRON_SECRET or INDEXNOW_TRIGGER_SECRET)
    const requiredSecret = process.env.CRON_SECRET || process.env.INDEXNOW_TRIGGER_SECRET;
    if (!requiredSecret) {
      return NextResponse.json(
        { error: "IndexNow trigger is disabled: trigger secret is not configured." },
        { status: 503 }
      );
    }

    const authHeader = req.headers.get("authorization");
    const cronHeader = req.headers.get("x-cron-secret");
    const providedToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : cronHeader?.trim();

    if (!providedToken || providedToken !== requiredSecret) {
      return NextResponse.json(
        { error: "Unauthorized. Authentication token is invalid or missing." },
        { status: 401 }
      );
    }

    // 2. Validate IndexNow Key configuration (no insecure fallback)
    const indexNowKey = process.env.INDEXNOW_KEY;
    if (!indexNowKey || indexNowKey.trim().length < 8) {
      return NextResponse.json(
        { error: "IndexNow service configuration error: valid INDEXNOW_KEY environment variable is missing." },
        { status: 503 }
      );
    }

    // 3. Abuse prevention: enforce minimum execution interval
    const now = Date.now();
    if (now - lastPingTimestamp < MIN_PING_INTERVAL_MS) {
      const waitSeconds = Math.ceil((MIN_PING_INTERVAL_MS - (now - lastPingTimestamp)) / 1000);
      return NextResponse.json(
        { error: `Throttled. IndexNow was triggered recently. Try again in ${waitSeconds}s.` },
        { status: 429, headers: { "Retry-After": waitSeconds.toString() } }
      );
    }

    // 4. Construct protocol-compliant URL list from verified static data only
    const host = "www.ahlulfirdaus.com";
    const baseUrl = `https://${host}`;

    const projectUrls = getAllProjectIds().map((id) => `${baseUrl}/work/${id}`);
    const blogUrls = getAllBlogSlugs().map((slug) => `${baseUrl}/blog/${slug}`);
    const artifactUrls = getAllArtifactIds().map((id) => `${baseUrl}/artifacts/${id}`);

    const candidateUrls = [
      `${baseUrl}/`,
      `${baseUrl}/blog`,
      `${baseUrl}/templates`,
      ...projectUrls,
      ...blogUrls,
      ...artifactUrls,
    ];

    // 5. Constrain and validate all URLs to strictly match the allowed domain
    const safeUrlList = candidateUrls.filter((rawUrl) => {
      try {
        const parsed = new URL(rawUrl);
        return ALLOWED_HOSTS.has(parsed.hostname) && parsed.protocol === "https:";
      } catch {
        return false;
      }
    });

    const payload = {
      host: host,
      key: indexNowKey.trim(),
      keyLocation: `${baseUrl}/${indexNowKey.trim()}.txt`,
      urlList: safeUrlList,
    };

    // 6. Dispatch outbound request to official IndexNow API
    const response = await fetch("https://api.indexnow.org/IndexNow", {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify(payload),
    });

    lastPingTimestamp = now;

    return NextResponse.json({
      success: true,
      status: response.status,
      submittedUrlsCount: safeUrlList.length,
    });
  } catch (error) {
    console.error("IndexNow ping failed with exception:", error instanceof Error ? error.name : "Unknown");
    return NextResponse.json(
      { success: false, error: "IndexNow dispatch failed." },
      { status: 500 }
    );
  }
}
