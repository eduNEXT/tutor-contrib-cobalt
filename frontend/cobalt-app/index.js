import { createElement, useEffect, useState } from "react";
import {
  Slot,
  WidgetOperationTypes,
  getActiveRoles,
  getProvidesAsStrings,
  providesCourseBarRolesId,
} from "@openedx/frontend-base";

import { COBALT_APP_ID, getCobaltConfig } from "../cobalt-platform";
import CobaltHeaderBase from "../cobalt-header/CobaltHeaderBase";
import CobaltDesktopHeaderContent from "../cobalt-header/CobaltDesktopHeaderContent";
import CobaltFooterContent, {
  getFooterOverride,
} from "../cobalt-footer/CobaltFooterContent";

// Cobalt app for the frontend-base site (Verawood+). The build copies the
// components here with cobalt-platform/frontend-base.js as the platform layer
// and registers this app with addApp(siteConfig, cobaltApp).
//
// Each operation REPLACEs the shell's desktop layout widget (relatedId) with
// ours (id). frontend-base drops an operation whose condition is not met
// before applying any, so with COBALT_ENABLE_* off (tenant MFE_CONFIG, read on
// every render) the shell's own APPEND stays and its default header/footer
// renders. Nothing from Open edX has to be imported as a fallback.
const isEnabled = (key) => !!getCobaltConfig()[key];

// Course pages: routes of the apps that opt into the shell's course bar (the
// instructor dashboard in Verawood). Same check as the shell's
// isCourseBarRoute(), which frontend-base does not export. Conditions are
// evaluated again when the active roles change, so client-side navigation
// switches between the two headers.
const isCoursePage = () => {
  const activeRoles = getActiveRoles();
  return getProvidesAsStrings(providesCourseBarRolesId).some((role) =>
    activeRoles.includes(role),
  );
};

// Same breakpoint as the shell's DesktopLayout/MobileLayout (and
// CobaltHeader.scss). The widget we replace hides itself below it so the
// shell's mobile header shows, exactly like the legacy MFEs, where Cobalt only
// fills header_desktop.v1.
const MOBILE_QUERY = "(max-width: 768px)";

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia(MOBILE_QUERY).matches,
  );
  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    const onChange = (event) => setIsMobile(event.matches);
    mql.addEventListener("change", onChange);
    setIsMobile(mql.matches);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return isMobile;
};

const desktopOnly = (Component) =>
  function CobaltSiteDesktopOnly() {
    return useIsMobile() ? null : createElement(Component);
  };

// Course pages show the course instead of the main menu, like the Cobalt
// learning header (CobaltLearningHeader) in the learning MFE and legacy course
// pages, so every course tab has the same header. The course app puts its
// course info in the shell's primaryLinks slot (the instructor dashboard's
// CourseInfoSlot), which the replaced desktop layout no longer renders.
const CobaltSiteCourseHeader = () =>
  createElement(
    CobaltHeaderBase,
    { logoDestination: `${getCobaltConfig().LMS_BASE_URL}/dashboard` },
    createElement(
      "div",
      { className: "chd-course-info flex-grow-1 d-flex" },
      createElement(Slot, {
        id: "org.openedx.frontend.slot.header.primaryLinks.v1",
      }),
    ),
  );

/** @type {import("@openedx/frontend-base").App} */
export const cobaltApp = {
  appId: COBALT_APP_ID,
  // An app config, even empty, so getAppConfig(COBALT_APP_ID) returns
  // commonAppConfig (the tenant MFE_CONFIG) merged in.
  config: {},
  slots: [
    // Two REPLACEs of the same widget with opposite page conditions: at most
    // one of them applies.
    {
      slotId: "org.openedx.frontend.slot.header.desktop.v1",
      id: "io.edunext.frontend.widget.cobalt.headerDesktop.v1",
      relatedId: "org.openedx.frontend.widget.header.desktopLayout.v1",
      op: WidgetOperationTypes.REPLACE,
      component: desktopOnly(CobaltDesktopHeaderContent),
      condition: {
        callback: () => isEnabled("COBALT_ENABLE_HEADER") && !isCoursePage(),
      },
    },
    {
      slotId: "org.openedx.frontend.slot.header.desktop.v1",
      id: "io.edunext.frontend.widget.cobalt.headerCourse.v1",
      relatedId: "org.openedx.frontend.widget.header.desktopLayout.v1",
      op: WidgetOperationTypes.REPLACE,
      component: desktopOnly(CobaltSiteCourseHeader),
      condition: {
        callback: () => isEnabled("COBALT_ENABLE_HEADER") && isCoursePage(),
      },
    },
    {
      slotId: "org.openedx.frontend.slot.footer.desktop.v1",
      id: "io.edunext.frontend.widget.cobalt.footerDesktop.v1",
      relatedId: "org.openedx.frontend.widget.footer.desktopLayout.v1",
      op: WidgetOperationTypes.REPLACE,
      component: CobaltFooterContent,
      // A footer_override replaces the footer even with the flag off, as in
      // the MFEs and legacy pages; CobaltFooterContent renders it.
      condition: {
        callback: () =>
          isEnabled("COBALT_ENABLE_FOOTER") ||
          !!getFooterOverride(getCobaltConfig()),
      },
    },
  ],
};

export default cobaltApp;
