import { getFile } from "@/lib/storage";

const KEY = /^(menu|qris|bukti)\/[0-9a-f-]{36}\.(jpg|pdf)$/;

export async function GET(_req: Request, ctx: RouteContext<"/api/files/[...key]">) {
  const key = (await ctx.params).key.join("/");
  if (!KEY.test(key)) return new Response("Not found", { status: 404 });
  try {
    const file = await getFile(key);
    return new Response(file.body?.transformToWebStream(), {
      headers: {
        "Content-Type": file.contentType,
        // Keys are random and never overwritten, so the content is immutable.
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
