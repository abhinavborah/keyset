
import { Painting } from "@/components/art/painting"

import { HeroCopy } from "./hero-copy"
import { PictureScreen } from "./picture-frame"
import { PICTURE_STATES } from "./picture-states"
import { ProductPicture } from "./product-picture"
import { SiteFooter } from "./site-footer"
import { SiteHeader } from "./site-header"
import { Below } from "./below"
import { SmoothScroll } from "./smooth-scroll"

// The landing page builds its examples from the same seed and rules as the app, once, when the site is built.
// The painting runs edge to edge and ends in a straight line. The product picture overlaps its lower edge.

export function Landing() {
  return (
    <div id="top" className="relative isolate min-h-svh bg-background">
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[820px] overflow-hidden sm:h-[1080px]">
        <Painting name="seaport" living eager y={1} className="sink absolute inset-x-0 -top-[110px] bottom-0" />
        <div className="absolute inset-0 bg-[#0f1a30]/56 sm:hidden" />
        <div className="absolute inset-0 bg-[linear-gradient(100deg,#0f1a30e6_0%,#0f1a30d0_40%,#0f1a3085_62%,#0f1a3026_78%,#0f1a3000_92%),linear-gradient(180deg,#0f1a30a6_0%,#0f1a3073_14%,#0f1a3000_32%)]" />
        <div className="film absolute inset-0" />
      </div>
      <SmoothScroll />
      <a href="#content" className="sr-only z-50 rounded-control bg-background px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <SiteHeader />

      <main id="content" tabIndex={-1} className="outline-none">
        <section className="mx-auto max-w-[1320px] px-5 pb-14 pt-[108px] sm:px-8 sm:pt-[132px]">
          <HeroCopy />

          <div className="enter [animation-delay:780ms] mt-10 sm:mt-14"><ProductPicture wideFrames={PICTURE_STATES.map((s, i) => <PictureScreen key={i} state={s} />)} compactFrames={PICTURE_STATES.map((s, i) => <PictureScreen key={i} state={s} compact />)} /></div>
        </section>

        <Below />
      </main>

      <SiteFooter />
    </div>
  )
}
