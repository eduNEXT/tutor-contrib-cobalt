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
// before applying any, so with ENABLE_COBALT_* off (tenant MFE_CONFIG, read on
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

// The shell renders a desktop slot and a mobile slot and shows one of them
// with the same breakpoint as useIsMobile (DesktopLayout/MobileLayout). Cobalt
// REPLACEs both layouts with the same header, each copy rendering only on its
// side, so small screens get the Cobalt header (its main menu behind a menu
// button) instead of the shell's mobile header.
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

const mobileOnly = (Component) =>
  function CobaltSiteMobileOnly() {
    return useIsMobile() ? createElement(Component) : null;
  };

// Course pages show the course instead of the main menu, like the Cobalt
// learning header (CobaltLearningHeader) in the learning MFE and legacy course
// pages, so every course tab has the same header. The course app puts its
// course info in the shell's primaryLinks slot (the instructor dashboard's
// CourseInfoSlot), which the replaced shell layouts no longer render.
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
    // Header: for each shell layout (desktop, mobile), two REPLACEs of its
    // widget with opposite page conditions, so at most one of them applies.
    {
      slotId: "org.openedx.frontend.slot.header.desktop.v1",
      id: "io.edunext.frontend.widget.cobalt.headerDesktop.v1",
      relatedId: "org.openedx.frontend.widget.header.desktopLayout.v1",
      op: WidgetOperationTypes.REPLACE,
      component: desktopOnly(CobaltDesktopHeaderContent),
      condition: {
        callback: () => isEnabled("ENABLE_COBALT_HEADER") && !isCoursePage(),
      },
    },
    {
      slotId: "org.openedx.frontend.slot.header.desktop.v1",
      id: "io.edunext.frontend.widget.cobalt.headerCourse.v1",
      relatedId: "org.openedx.frontend.widget.header.desktopLayout.v1",
      op: WidgetOperationTypes.REPLACE,
      component: desktopOnly(CobaltSiteCourseHeader),
      condition: {
        callback: () => isEnabled("ENABLE_COBALT_HEADER") && isCoursePage(),
      },
    },
    {
      slotId: "org.openedx.frontend.slot.header.mobile.v1",
      id: "io.edunext.frontend.widget.cobalt.headerMobile.v1",
      relatedId: "org.openedx.frontend.widget.header.mobileLayout.v1",
      op: WidgetOperationTypes.REPLACE,
      component: mobileOnly(CobaltDesktopHeaderContent),
      condition: {
        callback: () => isEnabled("ENABLE_COBALT_HEADER") && !isCoursePage(),
      },
    },
    {
      slotId: "org.openedx.frontend.slot.header.mobile.v1",
      id: "io.edunext.frontend.widget.cobalt.headerCourseMobile.v1",
      relatedId: "org.openedx.frontend.widget.header.mobileLayout.v1",
      op: WidgetOperationTypes.REPLACE,
      component: mobileOnly(CobaltSiteCourseHeader),
      condition: {
        callback: () => isEnabled("ENABLE_COBALT_HEADER") && isCoursePage(),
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
          isEnabled("ENABLE_COBALT_FOOTER") ||
          !!getFooterOverride(getCobaltConfig()),
      },
    },
  ],
};

export default cobaltApp;
