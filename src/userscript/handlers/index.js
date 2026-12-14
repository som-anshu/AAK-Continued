import { meta as overlayMeta, detect as detectOverlay, mitigate as mitigateOverlay, cleanup as cleanupOverlay } from './overlay.js';
import { meta as popupMeta, detect as detectPopup, mitigate as mitigatePopup, cleanup as cleanupPopup } from './popup.js';
import { meta as videoMeta, detect as detectVideo, mitigate as mitigateVideo, cleanup as cleanupVideo } from './video.js';
import { meta as baitMeta, detect as detectBait, mitigate as mitigateBait, cleanup as cleanupBait } from './bait.js';

export const handlers = [
  { meta: overlayMeta, detect: detectOverlay, mitigate: mitigateOverlay, cleanup: cleanupOverlay },
  { meta: popupMeta, detect: detectPopup, mitigate: mitigatePopup, cleanup: cleanupPopup },
  { meta: videoMeta, detect: detectVideo, mitigate: mitigateVideo, cleanup: cleanupVideo },
  { meta: baitMeta, detect: detectBait, mitigate: mitigateBait, cleanup: cleanupBait },
];
