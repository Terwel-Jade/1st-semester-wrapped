import { OpeningSlide } from "./OpeningSlide";
import { ProfileSlide } from "./ProfileSlide";
import { StandingSlide } from "./StandingSlide";
import { QuoteSlide } from "./QuoteSlide";
import { AchievementsSlide } from "./AchievementsSlide";
import { FunFactSlide } from "./FunFactSlide";
import { MomentsSlide } from "./MomentsSlide";
import { GiftSlide } from "./GiftSlide";
import { SongSlide } from "./SongSlide";
import { ClosingSlide } from "./ClosingSlide";
import type { SlideProps } from "./types";

/** Picks the right slide component for a slide definition. */
export function SlideRenderer(props: SlideProps) {
  switch (props.slide.kind) {
    case "opening":
      return <OpeningSlide {...props} />;
    case "profile":
      return <ProfileSlide {...props} />;
    case "standing":
      return <StandingSlide {...props} />;
    case "quote":
      return <QuoteSlide {...props} />;
    case "achievements":
      return <AchievementsSlide {...props} />;
    case "funFact":
      return <FunFactSlide {...props} />;
    case "moments":
      return <MomentsSlide {...props} />;
    case "gift":
      return <GiftSlide {...props} />;
    case "song":
      return <SongSlide {...props} />;
    case "closing":
      return <ClosingSlide {...props} />;
  }
}
