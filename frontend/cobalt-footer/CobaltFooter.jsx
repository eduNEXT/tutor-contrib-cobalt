import React from "react";
import DefaultFooter from "@edx/frontend-component-footer";

import { getCobaltConfig } from "../cobalt-platform";
import CobaltFooterContent, { getFooterOverride } from "./CobaltFooterContent";

// Cobalt footer for the legacy MFEs' org.openedx.frontend.layout.footer.v1
// slot. The frontend-base app does not use this file (the site has no
// frontend-component-footer): it renders CobaltFooterContent directly.
const CobaltFooter = () => {
  // Runtime kill-switch: when COBALT_ENABLE_FOOTER is falsy and there is no
  // footer_override (which CobaltFooterContent renders), fall back to the
  // default Open edX footer.
  const cfg = getCobaltConfig();
  if (!cfg?.COBALT_ENABLE_FOOTER && !getFooterOverride(cfg)) {
    return <DefaultFooter />;
  }

  return <CobaltFooterContent />;
};

export default CobaltFooter;
