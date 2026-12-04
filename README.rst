Tutor Contrib Cobalt
====================

⚠️ Warning
----------

This is an ``alpha`` / ``pilot`` version of the plugin. Expect changes and instability.

Overview
--------

``tutor-contrib-cobalt`` is a Tutor plugin by eduNEXT that brings modern,
token-based theming to Open edX Micro-Frontends (MFEs) through the Frontend
Plugin Framework (plugin slots), to the frontend-base site through a
frontend-base app (see `frontend-base site`_), and to legacy Django pages
through Mako templates.

The theme this plugin delivers is called **Cobalt**. The package is
``tutor-contrib-cobalt``, the Tutor plugin name is ``cobalt``, and both the
plugin settings and everything that belongs to the theme use the ``COBALT``
namespace:

- ``MFE_CONFIG`` keys: ``COBALT_ENABLE_*`` flags and ``COBALT_FOOTER_*``,
  ``COBALT_HEADER_*`` and ``COBALT_HOME_BANNER_*`` content keys.
- Components: ``frontend/cobalt-footer/`` (``CobaltFooter``),
  ``frontend/cobalt-header/`` (``CobaltDesktopHeader``,
  ``CobaltLearningHeader``) and
  ``frontend/cobalt-home-banner/`` (``CobaltHomeBanner``).
- ``frontend/cobalt-app/``: the frontend-base app (``cobaltApp``) that puts the
  same header and footer on the frontend-base site.
- ``frontend/cobalt-platform/``: the only place that imports platform APIs
  (config, user, analytics, i18n). ``index.js`` wraps frontend-platform for the
  MFEs and ``frontend-base.js`` wraps ``@openedx/frontend-base`` for the site;
  the components are the same on both.
- CSS classes, i18n message ids (``cobalt.*``) and plugin slot widget ids
  (``cobalt_*``).

See `Upgrading from the eduNEXT-named keys`_ if a site still uses the previous
key names.

Compatibility
-------------

Supported and tested with:

- Tutor 21 (Ulmo)
- Tutor 22 (Verawood)

The same release serves both. The frontend-base support only takes effect where
tutor-mfe builds a frontend-base site, i.e. Tutor 22 with at least one
frontend-base app enabled. On Tutor 21, or on Tutor 22 with every frontend-base
app off, its patches have no consumer and the images are built exactly as
before.

Using it together with tutor-indigo
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

``tutor-indigo`` (v22.1.0 and later) sets ``PARAGON_THEME_URLS`` at the
settings level to load its brand CSS. A tenant that defines its own
``PARAGON_THEME_URLS`` (for example, the varsify CSS) overrides it, so this
plugin keeps working; tenants without that key get Indigo's brand. See the
`Tutor Indigo v22.1.0 comparison
<https://github.com/eduNEXT/heimdall-notebook/blob/main/explanation/comparativa-tutor-indigo-22.1.md>`_
in heimdall-notebook.

Installation
------------

.. code-block:: bash

    pip install git+https://github.com/eduNEXT/tutor-contrib-cobalt.git@<branch-or-tag>

Enable the plugin and save the configuration:

.. code-block:: bash

    tutor plugins enable cobalt
    tutor config save

MFE Footer
----------

The plugin ships a React footer (``frontend/cobalt-footer/``) and injects it
into the ``org.openedx.frontend.layout.footer.v1`` slot of every styled MFE,
hiding the default footer. Delivery uses "Option B" (see
``docs/decisions/0002``): the component is fetched from this repo by git ref at
build time and copied into each MFE source tree, so it compiles through the
MFE's own webpack — SCSS and i18n stay intact — using the MFE's own
react/paragon versions. No separate widget repo, no npm publishing.

Styled MFEs: ``account``, ``catalog``, ``communications``, ``discussions``,
``gradebook``, ``learner-dashboard``, ``learning``, ``ora-grading``,
``profile``. ``catalog`` must be built from its Open edX release branch
(e.g. ``release/ulmo.3``), not ``master``, which uses frontend-base.
(``authoring``/Studio uses a different slot and is a follow-up.)

Source ref of the frontend files
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

The image builds fetch the frontend and legacy files of this repo by git ref
(``COBALT_GIT_REF``). By default it is the exact commit that pip
installed, so installing the plugin is the only thing to pin:

.. code-block:: bash

    pip install "git+https://github.com/eduNEXT/tutor-contrib-cobalt.git@<branch-tag-or-sha>"
    tutor config save
    tutor images build mfe openedx

The build then uses the same commit as the installed plugin code, even if the
branch moves afterwards. Installs that do not record a commit (release or
editable installs) fall back to ``master``. To force another ref:

.. code-block:: bash

    tutor config save --set COBALT_GIT_REF=<tag-or-sha>

Configuration
-------------

The footer reads everything from ``MFE_CONFIG`` via ``getConfig()``. Set the keys
through Tutor settings or per tenant (eox-tenant). The Cobalt footer only
renders when ``COBALT_ENABLE_FOOTER`` is ``true`` (the plugin's default) and
``footer_override`` is not set (see `Custom HTML footer`_); every other key is
optional, and when it is
missing or empty the footer uses the fallback below. The list
keys (``COBALT_FOOTER_NAV_COLUMNS``, ``COBALT_FOOTER_SOCIAL_LINKS``) fall back
only when missing: an empty list (``[]``) shows no columns or no social icons,
in both the MFE and the legacy footer.

.. list-table::
   :header-rows: 1
   :widths: 30 70

   * - Key
     - If not set
   * - ``footer_override``
     - The footer is not replaced: the Cobalt footer or the default Open edX
       footer is shown, depending on ``COBALT_ENABLE_FOOTER``. When set to a
       non-empty string, that HTML replaces the whole footer, regardless of
       ``COBALT_ENABLE_FOOTER`` (see `Custom HTML footer`_).
   * - ``COBALT_ENABLE_FOOTER``
     - ``true``: the plugin sets it by default. Set it to ``false`` to show the
       default Open edX footer instead of the Cobalt footer (unless
       ``footer_override`` is set).
   * - ``COBALT_FOOTER_LOGO_SRC``
     - ``LOGO_TRADEMARK_URL`` (the platform logo).
   * - ``COBALT_FOOTER_LOGO_URL``
     - ``LMS_BASE_URL``.
   * - ``COBALT_FOOTER_LOGO_ALT``
     - Translated text "Platform logo".
   * - ``COBALT_FOOTER_LOGO_TARGET``
     - ``_self``.
   * - ``COBALT_FOOTER_DESCRIPTION``
     - Translated text "Empowering learners everywhere with world-class
       online education."
   * - ``COBALT_FOOTER_NAV_COLUMNS``
     - Three columns (About, Legal, Connect) linking to ``LMS_BASE_URL`` +
       ``/about``, ``/blog``, ``/careers``, ``/news``, ``/tos``, ``/privacy``,
       ``/accessibility``, ``/contact`` and ``/support``. Some of these pages
       may not exist on a given site; set this key in production.
   * - ``COBALT_FOOTER_SOCIAL_LINKS``
     - edX/Open edX accounts on Facebook, X, LinkedIn, Instagram, YouTube
       and GitHub. Set this key in production.
   * - ``COBALT_FOOTER_EXTRA_LINKS``
     - No extra links.
   * - ``COBALT_FOOTER_COPYRIGHT``
     - Translated text "© {current year} eduNEXT. All rights reserved."
   * - ``COBALT_FOOTER_OPENEDX_LOGO_SRC`` / ``_URL`` / ``_ALT``
     - Official "Powered by Open edX" logo, linking to https://open.edx.org/.
   * - ``COBALT_FOOTER_EDUNEXT_LOGO_SRC`` / ``_URL`` / ``_ALT``
     - eduNEXT logo, linking to https://www.edunext.co.

Example of the structured keys, as they go in ``MFE_CONFIG`` (Tutor settings or
the tenant configuration):

.. code-block:: json

   {
     "COBALT_ENABLE_FOOTER": true,
     "COBALT_FOOTER_LOGO_SRC": "https://example.com/static/logo.png",
     "COBALT_FOOTER_LOGO_URL": "https://example.com",
     "COBALT_FOOTER_DESCRIPTION": "Learn anytime, anywhere.",
     "COBALT_FOOTER_NAV_COLUMNS": [
       {
         "title": "About",
         "links": [
           { "txt": "About us", "url": "https://example.com/about" },
           { "txt": "Blog", "url": "https://blog.example.com", "target": "_blank" }
         ]
       },
       {
         "title": "Legal",
         "links": [
           { "txt": "Terms of Service", "url": "https://example.com/tos" },
           { "txt": "Privacy Policy", "url": "https://example.com/privacy" }
         ]
       }
     ],
     "COBALT_FOOTER_SOCIAL_LINKS": [
       { "key": "linkedin", "url": "https://www.linkedin.com/company/example", "label": "LinkedIn" },
       { "key": "github", "url": "https://github.com/example", "label": "GitHub" }
     ],
     "COBALT_FOOTER_EXTRA_LINKS": [
       { "txt": "Accessibility", "url": "https://example.com/accessibility" }
     ],
     "COBALT_FOOTER_COPYRIGHT": "© 2026 Example Inc. All rights reserved."
   }

- ``COBALT_FOOTER_NAV_COLUMNS``: each column has a ``title`` and a list of ``links``.
- Links (``COBALT_FOOTER_NAV_COLUMNS`` and ``COBALT_FOOTER_EXTRA_LINKS``): ``txt`` and ``url``
  are required; ``target`` is optional and defaults to ``_self``.
- ``COBALT_FOOTER_SOCIAL_LINKS``: ``key`` selects the icon and must be one of
  ``facebook``, ``twitter``, ``linkedin``, ``instagram``, ``youtube`` or
  ``github``; ``label`` is the accessible name of the link.

Colors come from Paragon design tokens (``--pgn-color-*``), so per-tenant
varsify variants restyle the footer without touching this plugin.

Custom HTML footer
^^^^^^^^^^^^^^^^^^

``footer_override`` lets a tenant replace the whole footer with its own HTML.
It is the same key that bragi's ``footer.html`` uses on legacy pages, and the one
customers already configure in the Control Center (Look & Feel → Footer,
"custom HTML"), so MFEs, the frontend-base site and legacy pages share one
mechanism. The behavior is the same in all of them:

- If ``footer_override`` is a non-empty string, it replaces the whole footer,
  as in bragi, regardless of ``COBALT_ENABLE_FOOTER``.
- Otherwise nothing changes: the Cobalt footer when ``COBALT_ENABLE_FOOTER`` is
  ``true`` (the default), and the default Open edX footer (MFEs), the shell's
  footer (frontend-base site) or ``footer-original.html`` (legacy) when it is
  set to ``false``. The ``COBALT_ENABLE_FOOTER`` kill switch keeps its meaning.

Where to set it:

- **MFEs** only see ``MFE_CONFIG``, so the value must be there:
  ``MFE_CONFIG.footer_override``, next to the other keys (Tutor settings or the
  tenant configuration). The Control Center value (``custom_override_html``)
  reaches ``MFE_CONFIG`` through the xman mfe profile mapping; until that
  mapping exists, set ``MFE_CONFIG.footer_override`` by hand.
- **frontend-base site**: the same ``MFE_CONFIG.footer_override``, which
  ``/api/frontend_site_config/v1/`` passes to the apps like the other
  ``COBALT_*`` keys. The differences below for the MFEs apply to the site too.
- **Legacy pages** read the tenant's root ``footer_override`` key through the
  theming options, the same way bragi does.

.. code-block:: json

   {
     "footer_override": "<div style=\"padding: 24px\"><a href=\"https://example.com\">Example</a></div>"
   }

Differences between the MFEs and the legacy pages:

- The MFEs do not load the LMS CSS, so classes and icon fonts that rely on it
  (for example Font Awesome ``fa fa-*`` icons copied from legacy markup) do not
  render in the MFEs. Use inline styles, inline SVG, or a stylesheet ``<link>``
  inside the HTML.
- ``<script>`` tags do not run in the MFEs (the HTML is injected with
  ``dangerouslySetInnerHTML``), while they do in the legacy Mako footer.
  Iframe embeds work in both.
- The MFE footer is wrapped in ``<footer role="contentinfo" class="footer-override">``.
  It does not use the Cobalt footer classes, so the Cobalt background and text
  colors do not apply to the custom HTML. Link clicks inside it still send the
  ``edx.bi.footer.link`` tracking event.

.. warning::

   ``footer_override`` is customer-editable HTML (it is saved from the Control
   Center). It is rendered as is, with no sanitization, the same trust model as
   the legacy footer (``| n`` in bragi). Sanitizing would also break the iframe
   embeds that customers use. Only give footer editing to people you trust with
   scripts on the legacy pages and arbitrary markup in the MFEs.

Legacy (Django/Mako) footer
---------------------------

The plugin also ships a legacy footer (``legacy/footer.html``, Mako) that reads
the **same** ``COBALT_FOOTER_*`` ``MFE_CONFIG`` keys as the React MFE footer. This keeps
legacy Django pages and the MFEs consistent from a single config source — two
thin renderers, one config — without compiling React into Django (see
``docs/decisions/0004``).

It is delivered at openedx image build time (same git-ref delivery as the MFE
side) by **delegation**: every ``lms/templates/footer.html`` in the image — core
and every theme under ``/openedx/themes`` (e.g. ``bragi``) — is renamed to
``footer-original.html`` in place, and the Cobalt footer takes its name.

``COBALT_ENABLE_FOOTER`` is ``true`` by default (same as the MFE footer). A
non-empty ``footer_override`` replaces the whole footer regardless of it (see
`Custom HTML footer`_). When it is ``false`` and ``footer_override`` is not set,
the legacy footer
includes ``footer-original.html``, which the theme lookup
resolves exactly as ``footer.html`` would have been resolved without this
plugin: the active theme's own footer, its parent's, or Open edX core.

The legacy footer looks the same as the MFE footer: same markup structure, same
defaults and the same Paragon color tokens (``--pgn-color-*``) as
``CobaltFooter.scss``. It loads the tenant's tokens itself from
``MFE_CONFIG["PARAGON_THEME_URLS"]`` (the theme variant, e.g. the varsify CSS),
the same file the MFEs load, so it does not depend on the legacy theme. Only the
variant is loaded; the Paragon ``core`` stylesheet would restyle the legacy page.

Fonts
^^^^^

Paragon splits its tokens in two layers: **core** (typography, spacing, sizes)
and **theme variants** (colors). The MFEs load the variant first and the Paragon
``core`` stylesheet after it, so a variant can change colors but not typography.
A varsify file defines both kinds of tokens, but it is usually registered only
as a variant, so its font never reaches the MFEs: they render Paragon's default
font, and the legacy footer does the same so that both footers match.

To use the tenant's font, register the same file also as the core brand
override in the tenant's ``MFE_CONFIG``. The MFEs load it right after Paragon
``core``, and the legacy footer detects it and uses the same font:

.. code-block:: json

   {
     "PARAGON_THEME_URLS": {
       "core": {
         "urls": {
           "default": "<Paragon core stylesheet URL>",
           "brandOverride": "<varsify CSS URL>"
         }
       },
       "defaults": { "light": "light" },
       "variants": { "light": { "url": "<varsify CSS URL>" } }
     }
   }

This changes the font of every MFE of the tenant, not only the footer.

.. warning::

   Only themes baked into the image are covered: a theme mounted at runtime
   (volume, ``tutor dev``) hides the build-time change. Content parity is
   config-driven; **structure** changes must be kept in sync across both
   renderers (``frontend/cobalt-footer/`` and ``legacy/footer.html``).

Legacy footer configuration and fallbacks
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

The legacy footer reads the same ``MFE_CONFIG`` keys as the MFE footer, resolved
the same way as ``/api/mfe_config/v1``: tenant configuration first, Django
settings second. It only renders when ``COBALT_ENABLE_FOOTER`` is ``true`` (the
plugin's default) and ``footer_override`` is not set.

Every other ``COBALT_FOOTER_*`` key has the same fallback as in the MFE footer (see
`Configuration`_). The differences are:

.. list-table::
   :header-rows: 1
   :widths: 30 70

   * - Key
     - If not set
   * - ``footer_override`` (tenant root key, read like bragi's ``footer.html``)
     - The footer is not replaced: the Cobalt footer, or the footer the site
       would show without this plugin when ``COBALT_ENABLE_FOOTER`` is
       ``false``.
       When set to a non-empty string, that HTML replaces the whole footer,
       regardless of ``COBALT_ENABLE_FOOTER`` (see `Custom HTML footer`_).
   * - ``COBALT_ENABLE_FOOTER``
     - ``true``: the plugin sets it by default. Set it to ``false`` to show the
       footer the site would show without this plugin: the active theme's
       footer (e.g. ``bragi``), its parent theme's, or the Open edX default
       (unless ``footer_override`` is set).
   * - ``LMS_BASE_URL`` (used by the default logo URL and navigation links)
     - Django's ``LMS_ROOT_URL``.
   * - ``LOGO_TRADEMARK_URL`` (default footer logo)
     - The platform logo, like the MFEs' build-time ``LOGO_TRADEMARK_URL``.
   * - ``PARAGON_THEME_URLS``
     - No theme tokens are loaded; colors fall back to Paragon's defaults.
   * - ``COBALT_FOOTER_BACKGROUND_COLOR`` (legacy only)
     - The same background as the MFE footer, ``--pgn-color-primary-700``. Set
       it only to force a different background on legacy pages.

MFE Home Banner (catalog)
-------------------------

The plugin also ships a custom home banner (``frontend/cobalt-home-banner/``)
and injects it into the catalog MFE's ``org.openedx.frontend.catalog.home_page.banner``
slot, hiding the default banner. Same delivery as the footer (Option B); the
component reuses the catalog MFE's own building blocks via its ``@src`` alias.

Everything customizable comes from ``MFE_CONFIG``, not varsify: varsify cannot
emit the catalog-specific CSS variables. Use varsify only for Paragon colors.
The Cobalt banner only renders when ``COBALT_ENABLE_HOME_BANNER`` is ``true``
(the plugin's default).

Home banner configuration and fallbacks
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. list-table::
   :header-rows: 1
   :widths: 30 70

   * - Key
     - If not set
   * - ``COBALT_ENABLE_HOME_BANNER``
     - ``true``: the plugin sets it by default. Set it to ``false`` to show the
       default catalog banner instead of the Cobalt banner.
   * - ``COBALT_HOME_BANNER_BACKGROUND_IMAGE``
     - The catalog default: no background image.
   * - ``COBALT_HOME_BANNER_BACKGROUND_COLOR``
     - The catalog default: Paragon ``--pgn-color-gray-500``.
   * - ``COBALT_HOME_BANNER_TITLE``
     - Translated text "Welcome to {SITE_NAME}".
   * - ``COBALT_HOME_BANNER_SUBTITLE``
     - Translated text "It works! Powered by the Open edX® Platform".

The search field and the promo video keep the catalog behavior: the search field
shows only when ``ENABLE_COURSE_DISCOVERY`` is ``true``, and the promo video uses
``HOMEPAGE_PROMO_VIDEO_YOUTUBE_ID``.

Custom HTML around the home courses list (catalog)
--------------------------------------------------

A tenant can add its own HTML above and below the course cards of the catalog
home page, like bragi's ``home_features_html`` and ``home_text_bottom_html``.
The plugin inserts ``frontend/cobalt-home-html/`` into the catalog MFE's
``org.openedx.frontend.catalog.home_page.courses_list`` slot, before and after
the default course list.

.. list-table::
   :header-rows: 1
   :widths: 35 65

   * - Key (``MFE_CONFIG``)
     - What it does
   * - ``COBALT_HOME_COURSES_TOP_HTML``
     - HTML between the home banner and the course cards, wrapped in
       ``<div class="cobalt-home-courses-top">``. If not set or empty, nothing
       is rendered.
   * - ``COBALT_HOME_COURSES_BOTTOM_HTML``
     - HTML after the course cards, wrapped in
       ``<div class="cobalt-home-courses-bottom">``. If not set or empty,
       nothing is rendered.

- The HTML is rendered as is, like ``footer_override``: it is not sanitized, so
  ``class``, ``style`` attributes and ``<style>`` tags work. ``<script>`` tags
  do not run.
- The text is not translated: the same HTML is shown in every language.
- To hide the course cards and keep only the custom HTML, set
  ``"NON_BROWSABLE_COURSES": true`` in ``MFE_CONFIG``. This is a catalog
  setting: it also hides "Discover New" in the catalog header, but ``/courses``
  stays reachable. Both HTML sections still render.
- Only the catalog MFE home page. The legacy LMS home page keeps using the
  theme's own keys (bragi's ``home_*_html``), and catalog is not on the
  frontend-base site until Willow.

Styling the custom HTML
^^^^^^^^^^^^^^^^^^^^^^^

The catalog MFE does not load the legacy CSS of the tenant
(``css_overrides_inline_extra``, ``css_overrides_file_extra``), so HTML copied
from a bragi home page loses its classes. In order of preference:

1. **Paragon classes.** The MFEs already load Paragon and its utility classes.
   Color classes use the tenant's Paragon tokens, so the sections follow its
   palette. For example: layout (``container-xl``, ``row``, ``col-md-8``,
   ``py-6``, ``text-center``, ``img-fluid``), text (``display-2``, ``h2``,
   ``lead``), color (``bg-primary-500``, ``bg-light-200``, ``text-white``,
   ``text-primary-500``) and buttons (``btn btn-brand``,
   ``btn btn-inverse-brand``, ``rounded-pill``).
2. **``style`` attributes or a ``<style>`` tag** in the same HTML, for what the
   classes do not cover. For colors, prefer the tokens
   (``var(--pgn-color-primary-500)``) over fixed values, so a palette change
   also reaches these sections.
3. **A CSS file** registered as ``PARAGON_THEME_URLS.core.urls.brandOverride``
   (see `Fonts`_). It loads on every MFE, so scope
   every rule to ``.cobalt-home-courses-top`` or ``.cobalt-home-courses-bottom``.
   ``brandOverride`` takes one URL: if the tenant already uses it for its
   varsify file, add these rules to that same file.

Example of a top section with Paragon classes only:

.. code-block:: json

   {
     "MFE_CONFIG": {
       "COBALT_HOME_COURSES_TOP_HTML": "<section class=\"bg-primary-500 text-white py-6\"><div class=\"container-xl\"><div class=\"row align-items-center\"><div class=\"col-md-8\"><h2 class=\"text-white\">Start learning with the Fundamentals!</h2><p class=\"lead\">A short introduction to the key concepts.</p><a class=\"btn btn-inverse-brand rounded-pill\" href=\"/courses\">Get started</a></div><div class=\"col-md-4\"><img class=\"img-fluid\" src=\"https://example.com/image.jpg\" alt=\"\"></div></div></div></section>",
       "COBALT_HOME_COURSES_BOTTOM_HTML": "<section class=\"py-6 text-center\"><div class=\"container-xl\"><h2 class=\"text-primary-500\">Our partners</h2><img class=\"img-fluid\" src=\"https://example.com/logos.png\" alt=\"Partner logos\"></div></section>"
     }
   }

Moving a bragi home page:

.. list-table::
   :header-rows: 1
   :widths: 50 50

   * - bragi (legacy home)
     - Cobalt (catalog home)
   * - ``home_intro_html``
     - The home banner (``COBALT_HOME_BANNER_*``)
   * - ``home_features_html`` + ``home_text_html``
     - ``COBALT_HOME_COURSES_TOP_HTML``
   * - ``home_text_bottom_html``
     - ``COBALT_HOME_COURSES_BOTTOM_HTML``
   * - ``HOMEPAGE_COURSE_MAX``
     - ``MFE_CONFIG.HOMEPAGE_COURSE_MAX`` (catalog setting)

MFE Header
----------

The plugin ships a Cobalt header (``frontend/cobalt-header/``) in two variants
that share the same chrome (``CobaltHeaderBase``: logo, main menu, Help link,
user menu, Sign in / Register):

- ``CobaltDesktopHeader``, injected into
  ``org.openedx.frontend.layout.header_desktop.v1`` and
  ``org.openedx.frontend.layout.header_mobile.v1`` (Wrap of the default) for
  the MFEs that use ``frontend-component-header``'s standard header:
  ``account``, ``catalog``, ``communications``, ``discussions``, ``gradebook``,
  ``learner-dashboard``, ``ora-grading``, ``profile``.
- ``CobaltLearningHeader``, injected into
  ``org.openedx.frontend.layout.header_learning.v1`` in ``learning``. It keeps
  what ``LearningHeader`` needs: the course lockup (org, number and title) in
  place of the main menu, and ``showUserDropdown``.

Not covered yet (see `Roadmap`_): the Studio header (``authoring``). The
frontend-base site gets the header from ``cobaltApp`` instead (see
`frontend-base site`_).

Small screens (768px and below) show the same Cobalt header in every renderer
(MFEs, learning, legacy pages and the frontend-base site) instead of the Open
edX mobile header:

- The main menu (``COBALT_HEADER_MAIN_MENU``) moves behind a menu button, left
  of the logo, that opens it below the bar, one link per row. Escape, a click
  outside it or a chosen link closes it. Without a main menu there is no
  button.
- Course pages (no main menu) show the same course lockup as on desktop; the
  course title is truncated first when the bar is short of room.
- The username is hidden (only the avatar shows) and, below 576px, so is the
  Register button: anonymous users get Sign in, whose page links to
  registration. The logo shrinks if the bar is still short of room, so the
  page never scrolls sideways.
- ``COBALT_ENABLE_HEADER`` off restores the Open edX mobile header too.

The header reuses the session data from ``AppContext`` (login state, avatar,
username) instead of rebuilding it and keeps the base logged-in / logged-out
buttons.

Both variants show the notifications bell
(``org.openedx.frontend.layout.header_notifications_tray.v1``) before Help, as
the Open edX header does, in the MFEs whose ``frontend-component-header`` has
it (8.2 and later: most Verawood MFEs). With an older header (all of Ulmo;
``catalog``, ``communications`` and ``gradebook`` in Verawood) there is no
bell, and the MFE build prints a ``Module not found`` warning for that optional
import.

Header configuration and fallbacks
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

The Cobalt header only renders when ``COBALT_ENABLE_HEADER`` is ``true`` (the
plugin's default).

.. list-table::
   :header-rows: 1
   :widths: 30 70

   * - Key
     - If not set
   * - ``COBALT_ENABLE_HEADER``
     - ``true``: the plugin sets it by default. Set it to ``false`` to show the
       default Open edX desktop header instead of the Cobalt header.
   * - ``COBALT_HEADER_MAIN_MENU``
     - No main menu. The menu the host MFE passes to the header is ignored,
       so MFE and legacy pages render the same links (see `Keeping the MFE
       and legacy headers consistent`_).
   * - ``COBALT_HEADER_USER_MENU_EXTRA_LINKS``
     - User menu with only Dashboard, Profile, Account and Sign Out.
   * - ``LOGO_URL``
     - The logo the host MFE passes to the header.
   * - ``SITE_NAME``
     - The logo alt text the host MFE passes; otherwise "Home".
   * - ``LOGIN_URL`` / ``LOGOUT_URL``
     - ``LMS_BASE_URL`` + ``/login`` / ``/logout``.
   * - ``ACCOUNT_SETTINGS_URL``
     - ``LMS_BASE_URL`` + ``/account/settings``.
   * - ``ACCOUNT_PROFILE_URL``
     - ``PROFILE_MICROFRONTEND_URL``; otherwise ``LMS_BASE_URL``.

Example of the header keys, as they go in ``MFE_CONFIG`` (Tutor settings or the
tenant configuration):

.. code-block:: json

   {
     "COBALT_ENABLE_HEADER": true,
     "COBALT_HEADER_MAIN_MENU": [
       { "txt": "Courses", "url": "https://example.com/courses" },
       { "txt": "Programs", "url": "https://example.com/programs" },
       { "txt": "Blog", "url": "https://blog.example.com", "target": "_blank" }
     ],
     "COBALT_HEADER_USER_MENU_EXTRA_LINKS": [
       { "txt": "My certificates", "url": "https://example.com/certificates" },
       { "txt": "Help center", "url": "https://help.example.com" }
     ]
   }

- ``COBALT_HEADER_MAIN_MENU``: ``txt`` and ``url`` are required; ``target`` is optional
  and defaults to ``_self``.
- ``COBALT_HEADER_USER_MENU_EXTRA_LINKS``: ``txt`` and ``url`` are required. The links
  are added to the user dropdown after Dashboard, Profile and Account, and
  before "Sign Out"; they open in the same tab.

- ``SUPPORT_URL``: the Help link, before the user menu. Not shown if not set.

Keeping the MFE and legacy headers consistent
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

MFE pages and legacy Django pages only show the same header when the Cobalt
header is on and configured in one place. To get the same links everywhere:

1. Keep ``COBALT_ENABLE_HEADER`` at ``true`` (the plugin's default). When it
   is ``false``, each side renders its
   default Open edX header: every MFE shows the menu it builds itself (for
   example ``learner-dashboard`` and ``catalog`` show different links) and the
   legacy pages show the original ``header.html``. Those menus do not match;
   that is the upstream behavior, not a Cobalt bug.
2. Set ``COBALT_HEADER_MAIN_MENU``. It is the only source of the main menu:
   the menu the host MFE passes to the header is ignored on purpose, because
   it is MFE-specific and the legacy pages cannot see it. With the Cobalt
   header on and this key unset, no page shows a main menu.
3. Put both keys (and ``COBALT_HEADER_USER_MENU_EXTRA_LINKS``,
   ``SUPPORT_URL``) in ``MFE_CONFIG``: the tenant site configuration
   (eox-tenant) or, as the fallback, the ``MFE_CONFIG`` Django setting. The
   legacy header resolves it the same way as the MFE config API
   (``/api/mfe_config/v1``) that feeds the MFEs. A value set only in an MFE's
   build-time environment is not seen by the legacy pages.

Expected differences: course pages (the ``learning`` MFE, legacy course pages
and the instructor dashboard on the frontend-base site) show the course lockup
instead of the main menu, and MFEs outside the list above (``authoring``)
keep the default Open edX header.

Colors come from Paragon design tokens (``--pgn-color-*``), varsify per tenant,
same as the footer.

Legacy (Django/Mako) header
^^^^^^^^^^^^^^^^^^^^^^^^^^^

Same approach as the `Legacy (Django/Mako) footer`_: ``legacy/header/header.html``
reads the same ``COBALT_HEADER_*`` keys and renders the same markup and tokens
as the React header, so legacy Django pages match the MFEs. On course pages it
shows the course lockup, like ``CobaltLearningHeader``.

At openedx image build time every ``lms/templates/header/header.html`` (core and
every theme under ``/openedx/themes``) is renamed to ``header-original.html``
in place and the Cobalt header takes its name. When ``COBALT_ENABLE_HEADER`` is
``false``, it includes ``header/header-original.html``, resolved by the theme lookup.
The same warning applies: themes mounted at runtime hide the build-time change,
and structure changes must be kept in sync across ``frontend/cobalt-header/``
and ``legacy/header/header.html``.

frontend-base site
------------------

From Verawood, tutor-mfe builds a single frontend-base **site** besides the
legacy MFEs. Every frontend-base app enabled in tutor-mfe (``instructor-dashboard``
in Verawood; ``authn``, ``learner-dashboard``, ``catalog`` and others from Willow)
runs inside that site, and the header and footer belong to the site's shell, not
to each app. FPF slots do not exist there, so Cobalt ships as its own
frontend-base app, ``cobaltApp`` (``frontend/cobalt-app/``), registered in the
site with ``addApp``.

``cobaltApp`` REPLACEs two shell widgets with the same components the MFEs use:

.. list-table::
   :header-rows: 1
   :widths: 25 40 35

   * - Part
     - Shell slot / widget replaced
     - Flag
   * - Desktop header
     - ``org.openedx.frontend.slot.header.desktop.v1`` /
       ``org.openedx.frontend.widget.header.desktopLayout.v1``
     - ``COBALT_ENABLE_HEADER``
   * - Footer
     - ``org.openedx.frontend.slot.footer.desktop.v1`` /
       ``org.openedx.frontend.widget.footer.desktopLayout.v1``
     - ``COBALT_ENABLE_FOOTER``

Because the shell is shared, this covers **every app in the site**: an app that
tutor-mfe adds later gets the Cobalt header and footer with no change to this
plugin. It is the opposite of the MFEs, where each one is listed in
``plugin.py``.

Behavior:

- **Flag off**: each operation has a ``condition.callback`` on its flag, read on
  every render. frontend-base drops an operation whose condition is not met
  before applying any, so the shell's own header or footer renders. Nothing from
  Open edX is imported as a fallback. A ``footer_override`` still replaces the
  footer with the flag off (see `Custom HTML footer`_).
- **Course pages**: on the routes of apps that opt into the shell's course bar
  (the instructor dashboard), the Cobalt header shows the course instead of
  the main menu, like the learning MFE and the legacy course pages, so every
  course tab has the same header. The course comes from the shell's
  ``header.primaryLinks.v1`` slot, where the course app adds it. This is a
  second REPLACE of the same shell widget, with the opposite condition.
- **Mobile** (768px and below, the shell's breakpoint): the shell's mobile
  layout is replaced the same way, with the same header and conditions, so
  small screens show the Cobalt header as in the MFEs (see `MFE Header`_).
- **Chromeless routes** (e.g. login): apps that ask the shell for no header and
  footer get none, Cobalt included.
- **Landmarks**: the shell already wraps the header in ``<header><nav>`` with a
  skip link, so on the site the Cobalt header renders a ``div`` and no skip link.
- **Widgets from other apps**: replacing the desktop layout also replaces the
  ``header.desktopLeft.v1`` and ``header.desktopRight.v1`` slots, where other
  apps add widgets (e.g. the bell of the notifications app). The Cobalt header
  renders both slots without the shell's own widgets, so those widgets still
  show, in the same order, next to the Cobalt menu and before Help.

Site configuration
^^^^^^^^^^^^^^^^^^

Same keys and fallbacks as the MFE header and footer (see `Configuration`_ and
`Header configuration and fallbacks`_). The site reads them from
``/api/frontend_site_config/v1/``, which turns the ``MFE_CONFIG`` of the
current tenant into the site config:

- ``COBALT_ENABLE_*``, ``COBALT_*``, ``SUPPORT_URL`` and the other keys it does
  not know end up in ``commonAppConfig``, which ``getAppConfig()`` merges into
  ``cobaltApp``'s config. Per tenant, as in the MFEs.
- ``LMS_BASE_URL``, ``STUDIO_BASE_URL``, ``LOGIN_URL``, ``LOGOUT_URL``,
  ``LOGO_URL``, ``SITE_NAME`` and ``BASE_URL`` move to the site config
  (``lmsBaseUrl``, ``headerLogoImageUrl``, ...). ``cobalt-platform/frontend-base.js``
  maps them back to the MFE names, so the components read the same keys.

Build
^^^^^

Nothing to configure: the same ``tutor images build mfe`` builds it.

- ``mfe-dockerfile-pre-npm-build-site`` fetches this repo at
  ``COBALT_GIT_REF`` and runs ``frontend/install-site.sh src/cobalt``,
  which copies the app, the components the site can use and the frontend-base
  platform layer. The MFE-only wrappers (``CobaltFooter.jsx``,
  ``CobaltDesktopHeader.jsx``, ``CobaltLearningHeader.jsx``) are not copied:
  they import ``frontend-component-header``/``-footer``, which the site does not
  have.
- ``mfe-site-config-imports-production`` and ``mfe-site-config-production``
  register the app in ``site.config.build.tsx``. Only the production patches
  are used: the dev site (``tutor dev``) does not run the Dockerfile patch, so
  it has no ``src/cobalt``.

Local development
^^^^^^^^^^^^^^^^^

To work on the app against a frontend-base checkout (an app repo such as
``frontend-app-instructor-dashboard``, or a site):

.. code-block:: bash

    make dev-site-sync SITE=<path to the checkout>

It copies the same files as the build into ``<checkout>/src/cobalt`` with
``install-site.sh`` and keeps them in sync. Then, in the checkout's
``site.config.dev.tsx``, import ``cobaltApp`` from ``./src/cobalt/cobalt-app``,
add it to ``apps`` and set ``runtimeConfigJsonUrl`` to the LMS
``/api/frontend_site_config/v1/`` so the ``COBALT_*`` keys arrive. Keep
``src/cobalt/`` and ``.cobalt-sync/`` out of git (``.git/info/exclude``).

Not covered yet: the catalog home banner (see `Roadmap`_).

Upgrading from the eduNEXT-named keys
-------------------------------------

Earlier versions used keys without a theme namespace. They are not read any
more; rename them in the Tutor settings and in every tenant configuration
(eox-tenant) before rebuilding the images:

.. list-table::
   :header-rows: 1
   :widths: 50 50

   * - Before
     - Now
   * - ``ENABLE_EDUNEXT_FOOTER``
     - ``COBALT_ENABLE_FOOTER``
   * - ``ENABLE_EDUNEXT_HEADER``
     - ``COBALT_ENABLE_HEADER``
   * - ``ENABLE_EDUNEXT_HOME_BANNER``
     - ``COBALT_ENABLE_HOME_BANNER``
   * - ``FOOTER_*`` (e.g. ``FOOTER_LOGO_SRC``, ``FOOTER_NAV_COLUMNS``)
     - ``COBALT_FOOTER_*`` (e.g. ``COBALT_FOOTER_LOGO_SRC``)
   * - ``HEADER_MAIN_MENU`` / ``HEADER_USER_MENU_EXTRA_LINKS``
     - ``COBALT_HEADER_MAIN_MENU`` / ``COBALT_HEADER_USER_MENU_EXTRA_LINKS``
   * - ``HOME_BANNER_*`` (e.g. ``HOME_BANNER_TITLE``)
     - ``COBALT_HOME_BANNER_*`` (e.g. ``COBALT_HOME_BANNER_TITLE``)

The standard Open edX keys the theme also reads (``LMS_BASE_URL``,
``LOGO_URL``, ``LOGO_TRADEMARK_URL``, ``SITE_NAME``, ``PARAGON_THEME_URLS``,
etc.) keep their names.

Upgrading to the ``COBALT_`` prefix
-----------------------------------

The on/off flags now start with ``COBALT_``. The previous names are not read.
Rename them in Tutor patches and in every eox-tenant tenant, including the ones
set to ``true``. The plugin turns the three flags on by default in the Tutor
settings ``MFE_CONFIG``, but a tenant's ``MFE_CONFIG`` replaces that one, so the
defaults do not reach it. A tenant that keeps an old flag set to ``true`` loses
the Cobalt component until it is renamed. In the settings ``MFE_CONFIG``, a
component disabled only through an old flag turns back on.

.. list-table::
   :header-rows: 1

   * - Previous name
     - New name
   * - ``ENABLE_COBALT_FOOTER``
     - ``COBALT_ENABLE_FOOTER``
   * - ``ENABLE_COBALT_HEADER``
     - ``COBALT_ENABLE_HEADER``
   * - ``ENABLE_COBALT_HOME_BANNER``
     - ``COBALT_ENABLE_HOME_BANNER``

Roadmap
-------

- Studio header (``authoring``, ``StudioHeader``) for Ulmo and Verawood.
- Catalog home banner on the frontend-base site (catalog moves to frontend-base
  in Willow), without depending on catalog internals.

Contributing
------------

- Fork the repository.
- Create a feature branch.
- Submit a pull request.

License
-------

See ``pyproject.toml`` for the current license declaration.
