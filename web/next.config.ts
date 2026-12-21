import type { NextConfig } from "next"

// Static files only: the app has no server, so any static host can serve out/.
const nextConfig: NextConfig = { output: "export", trailingSlash: true, images: { unoptimized: true } }

export default nextConfig
