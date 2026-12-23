import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Dropdown, Avatar, Button, Hyperlink } from "@openedx/paragon";

import {
  HEADER_IN_SHELL,
  HeaderExtensions,
  getCobaltConfig,
  getLoginRedirectUrl,
  sendTrackEvent,
  useAuthenticatedUser,
  useIntl,
} from "../cobalt-platform";
import messages from "./messages";
import "./CobaltHeader.scss";

// Shared Cobalt header chrome (logo, user menu, logged-out actions) used by
// every Cobalt header variant (desktop, learning): logo, Help link, user menu
// and logged-out actions. Each variant only decides what goes in the middle
// of the bar, so all of them (and legacy/header/header.html) look the same.
//
// The same header renders on desktop and small screens. A variant with a main
// menu passes it as `menu`: inline in the bar on desktop, and behind a menu
// button that opens it below the bar at 768px and below (CobaltHeader.scss).

// Paragon's Menu icon (@openedx/paragon/icons), inline so legacy/header/header.html
// can render the same markup.
const MENU_ICON_PATH = "M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z";

// Build the authenticated user dropdown items: the standard Open edX items
// (Dashboard / Profile / Account / Order History / Sign Out) plus any extras
// configured via MFE_CONFIG.COBALT_HEADER_USER_MENU_EXTRA_LINKS. Sign Out
// always stays last.
const buildUserMenu = (cfg, username, formatMessage) => {
  const lms = cfg.LMS_BASE_URL || "";
  const profileBase =
    cfg.ACCOUNT_PROFILE_URL || cfg.PROFILE_MICROFRONTEND_URL || lms;
  const accountBase = cfg.ACCOUNT_SETTINGS_URL || `${lms}/account/settings`;

  const items = [
    { txt: formatMessage(messages.dashboard), url: `${lms}/dashboard` },
    {
      txt: formatMessage(messages.profile),
      url: `${profileBase}/u/${username}`,
    },
    { txt: formatMessage(messages.account), url: accountBase },
  ];

  if (cfg.ORDER_HISTORY_URL) {
    items.push({
      txt: formatMessage(messages.orderHistory),
      url: cfg.ORDER_HISTORY_URL,
    });
  }

  (cfg.COBALT_HEADER_USER_MENU_EXTRA_LINKS || []).forEach((link) => {
    if (link && link.url && link.txt) {
      items.push({ txt: link.txt, url: link.url });
    }
  });

  items.push({
    txt: formatMessage(messages.signOut),
    url: cfg.LOGOUT_URL || `${lms}/logout`,
  });
  return items;
};

const CobaltHeaderBase = ({
  skipTo,
  logo,
  logoAltText,
  logoDestination,
  avatar,
  showUserArea,
  children,
  menu,
  help,
  actions,
}) => {
  const { formatMessage } = useIntl();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const menuToggleRef = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const authenticatedUser = useAuthenticatedUser();
  const cfg = getCobaltConfig();

  const loggedIn = !!authenticatedUser;
  const username = authenticatedUser?.username;
  const avatarSrc = authenticatedUser?.avatar || avatar;

  const logoSrc = cfg.LOGO_URL || logo;
  const logoAlt = cfg.SITE_NAME || logoAltText || "Home";
  const logoHref = logoDestination || cfg.LMS_BASE_URL || "/";

  // Close the small-screen menu on Escape (focus back on its button) or on a
  // click outside it, like the user menu dropdown.
  useEffect(() => {
    if (!menuOpen) {
      return undefined;
    }
    const onClick = (event) => {
      const target = /** @type {Node} */ (event.target);
      if (
        !menuRef.current?.contains(target) &&
        !menuToggleRef.current?.contains(target)
      ) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuToggleRef.current?.focus();
      }
    };
    // Capture phase, so a click that a child stops (e.g. a dropdown toggle)
    // still closes the menu.
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleLinkClick = (event) => {
    sendTrackEvent("edx.bi.header.link", {
      category: "outbound_link",
      label: event.currentTarget.getAttribute("href"),
    });
  };

  // Help link before the user menu, in every Cobalt header (and the legacy
  // one) when SUPPORT_URL is set. A variant can pass its own `help` element
  // (the learning header passes its plugin slot).
  const renderHelp = () => {
    if (!cfg.SUPPORT_URL) {
      return null;
    }
    return (
      <div className="chd-help">
        {help || (
          <a href={cfg.SUPPORT_URL} onClick={handleLinkClick}>
            {formatMessage(messages.help)}
          </a>
        )}
      </div>
    );
  };

  const renderUserMenu = () => {
    const items = buildUserMenu(cfg, username, formatMessage);
    return (
      <Dropdown className="chd-user-menu">
        <Dropdown.Toggle
          id="cobalt-header-user-menu"
          variant="outline-primary"
          className="chd-user-toggle d-inline-flex align-items-center"
        >
          <Avatar size="sm" src={avatarSrc} alt={username} className="mr-2" />
          <span className="d-none d-md-inline">{username}</span>
        </Dropdown.Toggle>
        <Dropdown.Menu alignRight className="chd-user-menu-content">
          {items.map((item) => (
            <Dropdown.Item
              key={item.url}
              href={item.url}
              onClick={handleLinkClick}
            >
              {item.txt}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown>
    );
  };

  // Both links bring the learner back to the current page afterwards, as the
  // default learning header does.
  const renderLoggedOut = () => {
    const here = global.location.href;
    const loginUrl = getLoginRedirectUrl(here);
    const registerUrl = `${cfg.LMS_BASE_URL}/register?next=${encodeURIComponent(here)}`;
    return (
      <div className="chd-auth-actions d-flex align-items-center">
        <Hyperlink
          destination={loginUrl}
          onClick={handleLinkClick}
          className="chd-nav-link"
        >
          {formatMessage(messages.signIn)}
        </Hyperlink>
        <Button
          as="a"
          href={registerUrl}
          variant="outline-primary"
          className="chd-register"
          onClick={handleLinkClick}
        >
          {formatMessage(messages.register)}
        </Button>
      </div>
    );
  };

  // On the frontend-base site the shell provides the <header> landmark and the
  // skip link, so the same markup goes in a plain div there.
  const Root = HEADER_IN_SHELL ? "div" : "header";

  return (
    <Root
      className={
        HEADER_IN_SHELL ? "cobalt-header chd-in-shell" : "cobalt-header"
      }
    >
      {!HEADER_IN_SHELL && (
        <a className="sr-only sr-only-focusable" href={skipTo}>
          {formatMessage(messages.skipNav)}
        </a>
      )}
      <div className="chd-container d-flex align-items-center">
        {menu && (
          <button
            ref={menuToggleRef}
            type="button"
            className="chd-menu-toggle"
            aria-label={formatMessage(messages.menuToggle)}
            aria-expanded={menuOpen}
            aria-controls="cobalt-header-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <path d={MENU_ICON_PATH} fill="currentColor" />
            </svg>
          </button>
        )}
        <a
          href={logoHref}
          className="chd-logo-link"
          aria-label={logoAlt}
          onClick={handleLinkClick}
        >
          <img className="chd-logo" src={logoSrc} alt={logoAlt} />
        </a>

        {menu && (
          // Choosing a link closes the menu (the page may not reload).
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
          <div
            ref={menuRef}
            id="cobalt-header-menu"
            className={menuOpen ? "chd-menu show" : "chd-menu"}
            onClick={(event) => {
              if (/** @type {Element} */ (event.target).closest("a")) {
                setMenuOpen(false);
              }
            }}
          >
            {menu}
          </div>
        )}

        {children}

        {/* Widgets other apps add to the header (frontend-base site only). */}
        <HeaderExtensions side="left" />

        {showUserArea && (
          <div className="chd-right ml-auto d-flex align-items-center">
            <HeaderExtensions side="right" />
            {loggedIn && actions}
            {loggedIn && renderHelp()}
            {loggedIn ? renderUserMenu() : renderLoggedOut()}
          </div>
        )}
      </div>
    </Root>
  );
};

CobaltHeaderBase.propTypes = {
  skipTo: PropTypes.string,
  logo: PropTypes.string,
  logoAltText: PropTypes.string,
  logoDestination: PropTypes.string,
  avatar: PropTypes.string,
  showUserArea: PropTypes.bool,
  children: PropTypes.node,
  // Main menu: inline on desktop, behind the menu button on small screens.
  menu: PropTypes.node,
  help: PropTypes.node,
  // Rendered before Help, like the Open edX header actions (e.g. the
  // notifications bell).
  actions: PropTypes.node,
};

CobaltHeaderBase.defaultProps = {
  skipTo: "#main",
  logo: null,
  logoAltText: null,
  logoDestination: null,
  avatar: null,
  showUserArea: true,
  children: null,
  menu: null,
  help: null,
  actions: null,
};

export default CobaltHeaderBase;
