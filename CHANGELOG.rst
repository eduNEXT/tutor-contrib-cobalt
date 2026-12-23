Changelog
=========

All notable changes to ``tutor-contrib-cobalt`` (named
``tutor-modern-theming`` up to 0.5.0). Versions follow `Semantic
Versioning <https://semver.org/>`_; while the major version is 0, a breaking
change bumps the minor version.

Every release works on Tutor 21 (Ulmo) and Tutor 22 (Verawood) unless its
entry says otherwise. From 0.6.0, pin it with ``pip install
"git+https://github.com/eduNEXT/tutor-contrib-cobalt.git@vX.Y.Z"``. By default,
the image builds use the installed commit. If you override
``COBALT_GIT_REF``, point it to the same version. Releases up to 0.5.0 use the
previous package and setting names.

0.7.0 (unreleased)
------------------

Added
~~~~~

- Custom HTML above and below the course cards of the catalog home page,
  like bragi's ``home_features_html`` and ``home_text_bottom_html``: new
  ``MFE_CONFIG`` keys ``COBALT_HOME_COURSES_TOP_HTML`` and
  ``COBALT_HOME_COURSES_BOTTOM_HTML``, inserted in the catalog
  ``home_page.courses_list`` slot. Nothing renders while they are empty. The
  README explains how to style the HTML (Paragon classes, ``style`` or a scoped
  ``brandOverride`` CSS) and how to hide the course cards with
  ``NON_BROWSABLE_COURSES``.
- Cobalt header on small screens (768px and below) in every renderer: the
  MFEs' ``header_mobile.v1``, the frontend-base site's mobile layout, the
  learning MFE and the legacy pages show the same Cobalt header as on desktop
  instead of the Open edX mobile header. The main menu moves behind a menu
  button that opens it below the bar. Course pages, the instructor dashboard
  included, keep the course header. Desktop does not change. With
  ``COBALT_ENABLE_HEADER`` off the Open edX mobile header renders. No
  configuration changes; rebuild the ``mfe`` and ``openedx`` images.

0.6.0 (2026-12-01)
------------------

Changed
~~~~~~~

- **Breaking**: the package and repository are renamed from
  ``tutor-modern-theming`` to ``tutor-contrib-cobalt``, the Python module from
  ``tutor_modern_theming`` to ``tutorcobalt``, and the Tutor plugin name to
  ``cobalt``. Rendered plugin files now belong under ``env/plugins/cobalt``.
- **Breaking**: ``MODERN_THEMING_GIT_REF`` is now ``COBALT_GIT_REF``, and
  ``TUTOR_MODERN_THEMING_VERSION`` is now ``COBALT_VERSION``.
- **Breaking**: ``ENABLE_COBALT_FOOTER``, ``ENABLE_COBALT_HEADER`` and
  ``ENABLE_COBALT_HOME_BANNER`` are now ``COBALT_ENABLE_FOOTER``,
  ``COBALT_ENABLE_HEADER`` and ``COBALT_ENABLE_HOME_BANNER``. The previous
  names are not read.

Upgrade notes
~~~~~~~~~~~~~

- Before deploying, add the new flags, with the same values, to custom Tutor
  patches and every eox-tenant tenant. The plugin turns them on by default, so
  a component disabled only through an old flag is turned on again.
- Disable ``tutor-modern-theming`` before uninstalling it. Then install
  ``tutor-contrib-cobalt``, enable ``cobalt``, remove old settings, save the
  configuration, rebuild the ``mfe`` and ``openedx`` images and redeploy.
- A tenant's ``MFE_CONFIG`` replaces the one in the Tutor settings, so the
  plugin defaults do not reach it. Rename every old flag there, including the
  ones set to ``true``; a tenant that keeps ``ENABLE_COBALT_*: true`` loses the
  Cobalt component until it is renamed.

0.5.0 (2026-11-30)
------------------

Added
~~~~~

- Cobalt desktop header and footer on the frontend-base site (Verawood
  ``instructor-dashboard`` and any other frontend-base app enabled in
  tutor-mfe), as a frontend-base app, ``cobaltApp``, that replaces the shell's
  desktop header and footer layouts. Same components, keys and fallbacks as
  the MFEs. With ``ENABLE_COBALT_HEADER`` / ``ENABLE_COBALT_FOOTER`` off, the
  shell's own header or footer renders. Built by the same ``tutor images build
  mfe``; no configuration changes. See "frontend-base site" in the README.
  Widgets that other apps add to the shell's desktop header (e.g. the
  notifications bell) still show next to the Cobalt menu. On course pages
  (the instructor dashboard) the header shows the course instead of the main
  menu, like the learning MFE and the legacy course pages. The tenant's
  ``footer_override`` replaces the footer there too, as in the MFEs.
- ``make dev-site-sync SITE=<path>`` to work on the app against a local
  frontend-base checkout.

Changed
~~~~~~~

- The components take every platform API (config, user, analytics, i18n) from
  ``frontend/cobalt-platform/``. The MFE builds now also copy
  ``cobalt-platform/index.js``. No change for tenants or for what the MFEs
  render.
- The view of the desktop header and of the footer moved to
  ``CobaltDesktopHeaderContent.jsx`` and ``CobaltFooterContent.jsx``.
  ``CobaltDesktopHeader.jsx`` and ``CobaltFooter.jsx`` keep the MFE fallback to
  the Open edX header and footer. ``CobaltFooterContent.jsx`` renders the
  ``footer_override``.

Notes
~~~~~

- On Tutor 21, or on Tutor 22 with every frontend-base app off, the new patches
  have no consumer: the images are built exactly as with 0.4.0.
- Not on the frontend-base site yet: the mobile header (the shell's one shows
  below 768px) and the catalog home banner.

0.4.0 (2026-11-30)
------------------

Added
~~~~~

- ``footer_override``: a non-empty custom HTML footer (the bragi key that the
  Control Center sets) replaces the whole footer in the MFEs and on legacy
  pages, regardless of ``ENABLE_COBALT_FOOTER``. See "Custom HTML footer" in
  the README.
  `#28 <https://github.com/eduNEXT/tutor-modern-theming/pull/28>`_

0.3.4 (2026-11-19)
------------------

Fixed
~~~~~

- The legacy header includes ``header-original.html`` from the right path, so
  legacy pages no longer fail with ``ENABLE_COBALT_HEADER`` off.

0.3.3 (2026-11-06)
------------------

Fixed
~~~~~

- With ``ENABLE_COBALT_HEADER`` off, the MFEs showed an empty Open edX desktop
  header: the slot now wraps the default header instead of hiding it, so it
  keeps the props the MFE gives it.
- The notifications bell of ``frontend-component-header`` 8.2 (most Verawood
  MFEs) shows in the Cobalt desktop and learning headers, before Help.

0.3.2 (2026-10-30)
------------------

Fixed
~~~~~

- ``__about__.py`` reports the right version (0.3.1 shipped with 0.3.0).
  `#20 <https://github.com/eduNEXT/tutor-modern-theming/pull/20>`_

0.3.1 (2026-10-30)
------------------

Fixed
~~~~~

- The legacy header and footer use the same fallbacks as the MFE ones.
  `#19 <https://github.com/eduNEXT/tutor-modern-theming/pull/19>`_
- README: how to keep the MFE and legacy headers consistent.
  `#18 <https://github.com/eduNEXT/tutor-modern-theming/pull/18>`_

0.3.0 (2026-10-30)
------------------

Added
~~~~~

- Cobalt learning header (``frontend-app-learning``) and legacy (Mako) header.
  `#17 <https://github.com/eduNEXT/tutor-modern-theming/pull/17>`_
- README: comparison with Tutor Indigo v22.1.0.
  `#16 <https://github.com/eduNEXT/tutor-modern-theming/pull/16>`_

0.2.0 (2026-10-27)
------------------

Changed
~~~~~~~

- **Breaking**: the theme is namespaced as Cobalt. ``ENABLE_EDUNEXT_*``,
  ``FOOTER_*``, ``HEADER_*`` and ``HOME_BANNER_*`` are now ``ENABLE_COBALT_*``
  and ``COBALT_*``; rename them in the Tutor settings and in every tenant (see
  "Upgrading from the eduNEXT-named keys" in the README).
  `#15 <https://github.com/eduNEXT/tutor-modern-theming/pull/15>`_

Fixed
~~~~~

- The legacy footer uses the same font as the MFE footer.
  `#11 <https://github.com/eduNEXT/tutor-modern-theming/pull/11>`_

0.1.0 (2026-10-15)
------------------

First release.

Added
~~~~~

- MFE footer via plugin slots, delivered by copying the component into each
  MFE at build time ("Option B").
  `#7 <https://github.com/eduNEXT/tutor-modern-theming/pull/7>`_
- Config-driven catalog home banner.
  `#8 <https://github.com/eduNEXT/tutor-modern-theming/pull/8>`_
- Standard desktop header.
  `#10 <https://github.com/eduNEXT/tutor-modern-theming/pull/10>`_
- Legacy (Mako) footer that reads the same ``MFE_CONFIG`` keys.
  `#9 <https://github.com/eduNEXT/tutor-modern-theming/pull/9>`_
- ``MODERN_THEMING_GIT_REF`` defaults to the installed commit.
  `#12 <https://github.com/eduNEXT/tutor-modern-theming/pull/12>`_
