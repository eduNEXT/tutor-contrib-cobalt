"""
tutor-contrib-cobalt: eduNEXT Cobalt theme plugin for Open edX.

The plugin delivers the Cobalt theme: MFE footer, desktop header and catalog
home banner (plugin slots), plus a legacy (Mako) footer. Everything the theme
reads from MFE_CONFIG is namespaced with COBALT (COBALT_ENABLE_*,
COBALT_FOOTER_*, COBALT_HEADER_*, COBALT_HOME_BANNER_*); the plugin's own Tutor
settings use the same prefix (COBALT_*).

Compatible with Tutor 21 (Ulmo) and Tutor 22 (Verawood): only stable
plugin APIs are used here.
"""
from __future__ import annotations

import json
import os
from glob import glob
from importlib import metadata

import importlib_resources
from tutor import hooks
from tutormfe.hooks import PLUGIN_SLOTS

from .__about__ import __version__

########################################
# CONFIGURATION
########################################

hooks.Filters.CONFIG_DEFAULTS.add_items(
    [
        ("COBALT_VERSION", __version__),
    ]
)

########################################
# TEMPLATE RENDERING
########################################

hooks.Filters.ENV_TEMPLATE_ROOTS.add_items(
    [str(importlib_resources.files("tutorcobalt") / "templates")]
)

# Rendered to $(tutor config printroot)/env/plugins/cobalt/<target>
hooks.Filters.ENV_TEMPLATE_TARGETS.add_items(
    [
        ("cobalt/build", "plugins"),
        ("cobalt/apps", "plugins"),
    ],
)

########################################
# PATCH LOADING
########################################

# Each file in tutorcobalt/patches/ is applied as a Tutor patch
# named after the file. The directory is intentionally empty in this base
# skeleton; theming patches are added in the follow-up.
for path in glob(
    str(importlib_resources.files("tutorcobalt") / "patches" / "*")
):
    if os.path.basename(path) in (".gitkeep", ".gitignore"):
        continue
    with open(path, encoding="utf-8") as patch_file:
        hooks.Filters.ENV_PATCHES.add_item(
            (os.path.basename(path), patch_file.read())
        )


########################################
# MFE FOOTER
########################################
#
# Delivery follows "Option B" (see docs/decisions/0002): the React component
# lives in this repo under frontend/cobalt-footer/ and is copied into each
# MFE source tree at build time, so it compiles through the MFE's own webpack
# (SCSS and i18n stay intact) using the MFE's own react/paragon versions.
#
# No separate widget repo, no npm publish. The component is fetched from this
# same repo by git ref at build time.

# Git ref of THIS repo that the image builds fetch the frontend and legacy
# files from (see the ADD patches below). It must match the installed plugin
# code, so by default it is the exact commit pip installed from git, read from
# the package's direct_url.json (PEP 610). Installs without a commit (release
# or editable installs) fall back to "master". Operators can still override it
# with COBALT_GIT_REF.
def _installed_git_ref() -> str:
    try:
        raw = metadata.distribution("tutor-contrib-cobalt").read_text("direct_url.json")
        commit = (json.loads(raw or "{}").get("vcs_info") or {}).get("commit_id")
    except (metadata.PackageNotFoundError, ValueError):
        commit = None
    return commit or "master"


hooks.Filters.CONFIG_DEFAULTS.add_items(
    [
        ("COBALT_GIT_REF", _installed_git_ref()),
    ]
)

COBALT_REPO = "https://github.com/eduNEXT/tutor-contrib-cobalt.git"


def _platform_copy(tmp_dir: str) -> str:
    """Dockerfile step that copies the frontend-platform layer of the Cobalt
    components (frontend/cobalt-platform/index.js) into a legacy MFE.

    Every component imports it from ../cobalt-platform. Copying the single file
    is idempotent, so the footer and header patches of the same MFE can both
    run it.
    """
    return (
        "RUN mkdir -p src/cobalt-platform && cp "
        + tmp_dir
        + "/frontend/cobalt-platform/index.js src/cobalt-platform/index.js"
    )

# MFEs whose compiled bundle exposes org.openedx.frontend.layout.footer.v1.
# authoring/Studio uses a different slot (studio_footer.v1) and is left to a
# follow-up.
COBALT_FOOTER_MFES = [
    "account",
    "catalog",
    "communications",
    "discussions",
    "gradebook",
    "learner-dashboard",
    "learning",
    "ora-grading",
    "profile",
]

FOOTER_SLOT_ID = "org.openedx.frontend.layout.footer.v1"

# Plugins injected into the footer slot: hide the default footer, insert
# CobaltFooter. CobaltFooter is brought into scope by the per-app
# runtime-definitions patch below, which tutor-mfe emits right before the
# addPlugins() call this config feeds — so there is no temporal-dead-zone.
FOOTER_SLOT_CONFIG = """
{
    op: PLUGIN_OPERATIONS.Hide,
    widgetId: 'default_contents',
},
{
    op: PLUGIN_OPERATIONS.Insert,
    widget: {
        id: 'cobalt_footer',
        type: DIRECT_PLUGIN,
        RenderWidget: CobaltFooter,
    },
},
"""

for mfe in COBALT_FOOTER_MFES:
    # 1. Delivery: fetch this repo at build time and copy the component into
    #    the MFE source tree.
    hooks.Filters.ENV_PATCHES.add_item(
        (
            f"mfe-dockerfile-pre-npm-build-{mfe}",
            "ADD --keep-git-dir=true "
            + COBALT_REPO
            + "#{{ COBALT_GIT_REF }} /tmp/tutor-contrib-cobalt\n"
            + "RUN cp -r /tmp/tutor-contrib-cobalt/frontend/cobalt-footer "
            + "src/cobalt-footer\n"
            + _platform_copy("/tmp/tutor-contrib-cobalt"),
        )
    )
    # 2. Definition: bring CobaltFooter into env.config.jsx scope for this MFE.
    #    require() (not a top-level import) because env.config.jsx is shared by
    #    every MFE and only these have the copied files.
    hooks.Filters.ENV_PATCHES.add_item(
        (
            f"mfe-env-config-runtime-definitions-{mfe}",
            "const CobaltFooter = require('./src/cobalt-footer').default;",
        )
    )
    # 3. Wiring: register the footer slot for this MFE.
    PLUGIN_SLOTS.add_item((mfe, FOOTER_SLOT_ID, FOOTER_SLOT_CONFIG))

# Enable the footer by default. Tenants can set
# MFE_CONFIG["COBALT_ENABLE_FOOTER"] = False (via settings or eox-tenant) to
# fall back to the default Open edX footer without rebuilding.
#
# A non-empty footer_override (custom HTML, saved from the Control Center)
# replaces the whole footer regardless of this flag, in the MFEs and in the
# legacy footer, like bragi's footer.html. See the README ("Custom HTML footer").
hooks.Filters.ENV_PATCHES.add_items(
    [
        (
            "openedx-lms-development-settings",
            'MFE_CONFIG["COBALT_ENABLE_FOOTER"] = True',
        ),
        (
            "openedx-lms-production-settings",
            'MFE_CONFIG["COBALT_ENABLE_FOOTER"] = True',
        ),
    ]
)


########################################
# LEGACY FOOTER (Django/Mako)
########################################
#
# Same config, second renderer (see docs/decisions/0004). The plugin ships a
# Mako footer (legacy/footer.html) that reads the SAME COBALT_FOOTER_*
# MFE_CONFIG keys as the React MFE footer, so legacy Django pages and the MFEs
# stay consistent from a single config source — without compiling React into
# Django.
#
# The exception is footer_override, which is read from the theming options like
# bragi's footer.html (not from MFE_CONFIG) and, when set, replaces the footer.
#
# Delegation, not replacement: comprehensive themes (e.g. bragi) ship their own
# lms/templates/footer.html, which wins over core in the template lookup. So at
# image build time, every footer.html in the image — core and every theme — is
# renamed to footer-original.html in place, and ours takes its name. When
# COBALT_ENABLE_FOOTER is off (and no footer_override is set), ours includes
# footer-original.html, which the theme lookup resolves exactly like
# footer.html would have been resolved without this plugin: the active theme's
# own footer, its parent's, or core's.
#
# Runs in "openedx-dockerfile", i.e. after the themes are copied into the image
# (COPY ./themes/) and after collectstatic: templates need no asset rebuild.
hooks.Filters.ENV_PATCHES.add_item(
    (
        "openedx-dockerfile",
        "ADD --keep-git-dir=true "
        + COBALT_REPO
        + "#{{ COBALT_GIT_REF }} /tmp/tutor-contrib-cobalt-legacy\n"
        + "RUN for f in /openedx/edx-platform/lms/templates/footer.html "
        + "$(find /openedx/themes -path '*/lms/templates/footer.html' 2>/dev/null); do \\\n"
        + "      d=$(dirname \"$f\"); \\\n"
        + "      [ -e \"$d/footer-original.html\" ] || mv \"$f\" \"$d/footer-original.html\"; \\\n"
        + "      cp /tmp/tutor-contrib-cobalt-legacy/legacy/footer.html \"$f\"; \\\n"
        + "    done",
    )
)


########################################
# MFE HOME BANNER (catalog)
########################################
#
# Custom home banner for the catalog MFE, plus tenant HTML around the home
# courses list (see below). Delivered the same way as the footer
# (Option B). Everything is driven by MFE_CONFIG via getConfig() — background
# image, title and subtitle — because varsify cannot emit the catalog-specific
# CSS vars (e.g. --catalog-home-page-banner-background-image). The component
# reuses the catalog MFE's own building blocks through its @src alias.

BANNER_MFE = "catalog"
BANNER_SLOT_ID = "org.openedx.frontend.catalog.home_page.banner"

BANNER_SLOT_CONFIG = """
{
    op: PLUGIN_OPERATIONS.Hide,
    widgetId: 'default_contents',
},
{
    op: PLUGIN_OPERATIONS.Insert,
    widget: {
        id: 'cobalt_home_banner',
        type: DIRECT_PLUGIN,
        RenderWidget: CobaltHomeBanner,
    },
},
"""

# 1. Delivery: copy the banner component into the catalog source tree. Uses
#    a distinct /tmp path: catalog also gets the footer's ADD.
hooks.Filters.ENV_PATCHES.add_item(
    (
        f"mfe-dockerfile-pre-npm-build-{BANNER_MFE}",
        "ADD --keep-git-dir=true "
        + COBALT_REPO
        + "#{{ COBALT_GIT_REF }} /tmp/tutor-contrib-cobalt-banner\n"
        + "RUN cp -r /tmp/tutor-contrib-cobalt-banner/frontend/cobalt-home-banner "
        + "src/cobalt-home-banner \\\n"
        + "    && cp -r /tmp/tutor-contrib-cobalt-banner/frontend/cobalt-home-html "
        + "src/cobalt-home-html\n"
        + _platform_copy("/tmp/tutor-contrib-cobalt-banner"),
    )
)
# 2. Definition: bring CobaltHomeBanner and the courses list HTML sections into
#    env.config.jsx scope for catalog.
hooks.Filters.ENV_PATCHES.add_item(
    (
        f"mfe-env-config-runtime-definitions-{BANNER_MFE}",
        "const CobaltHomeBanner = require('./src/cobalt-home-banner').default;\n"
        "const { CobaltHomeCoursesTop, CobaltHomeCoursesBottom } = "
        "require('./src/cobalt-home-html');",
    )
)
# 3. Wiring: register the home banner slot for catalog.
PLUGIN_SLOTS.add_item((BANNER_MFE, BANNER_SLOT_ID, BANNER_SLOT_CONFIG))

# Tenant HTML above and below the home courses list (bragi's home_features_html
# and home_text_bottom_html). The list is the slot's default content, at
# priority 50. Each section renders nothing while its MFE_CONFIG key is empty:
#   COBALT_HOME_COURSES_TOP_HTML, COBALT_HOME_COURSES_BOTTOM_HTML
# NON_BROWSABLE_COURSES hides only the list; these sections still render.
COURSES_LIST_SLOT_ID = "org.openedx.frontend.catalog.home_page.courses_list"

COURSES_LIST_SLOT_CONFIG = """
{
    op: PLUGIN_OPERATIONS.Insert,
    widget: {
        id: 'cobalt_home_courses_top',
        type: DIRECT_PLUGIN,
        priority: 10,
        RenderWidget: CobaltHomeCoursesTop,
    },
},
{
    op: PLUGIN_OPERATIONS.Insert,
    widget: {
        id: 'cobalt_home_courses_bottom',
        type: DIRECT_PLUGIN,
        priority: 90,
        RenderWidget: CobaltHomeCoursesBottom,
    },
},
"""

PLUGIN_SLOTS.add_item((BANNER_MFE, COURSES_LIST_SLOT_ID, COURSES_LIST_SLOT_CONFIG))

# Enable the custom banner by default. Tenants can set
# MFE_CONFIG["COBALT_ENABLE_HOME_BANNER"] = False to fall back to the default
# catalog banner without rebuilding. The banner content itself (background
# image, title, subtitle) is set per-tenant through these MFE_CONFIG keys:
#   COBALT_HOME_BANNER_BACKGROUND_IMAGE, COBALT_HOME_BANNER_BACKGROUND_COLOR,
#   COBALT_HOME_BANNER_TITLE, COBALT_HOME_BANNER_SUBTITLE
hooks.Filters.ENV_PATCHES.add_items(
    [
        (
            "openedx-lms-development-settings",
            'MFE_CONFIG["COBALT_ENABLE_HOME_BANNER"] = True',
        ),
        (
            "openedx-lms-production-settings",
            'MFE_CONFIG["COBALT_ENABLE_HOME_BANNER"] = True',
        ),
    ]
)


########################################
# MFE HEADER (standard header, desktop and mobile)
########################################
#
# Same Option B delivery as the footer. Only the STANDARD header
# (frontend-component-header's Header) exposes whole-header slots
# (header_desktop.v1 and header_mobile.v1), so this covers the MFEs that use
# it. CobaltDesktopHeader fills both, so small screens get the same Cobalt
# header (its main menu behind a menu button) instead of the Open edX one. The
# CobaltHeader reuses the auth data from AppContext / the slot props (login
# state, avatar, user menu) instead of rebuilding it, and reads MFE_CONFIG for
# the Cobalt extras (COBALT_HEADER_MAIN_MENU,
# COBALT_HEADER_USER_MENU_EXTRA_LINKS).
#
# The learning MFE does not render that header: it wraps LearningHeader in its
# own whole-header slot (header_learning.v1), covered below with
# CobaltLearningHeader. Not covered: Studio header (StudioHeader); see
# docs/decisions/0005.

# MFEs that render frontend-component-header's standard Header (i.e. expose
# org.openedx.frontend.layout.header_desktop.v1). catalog's CatalogHeader wraps
# that standard Header. Excludes learning (LearningHeader) and authoring
# (StudioHeader).
COBALT_HEADER_MFES = [
    "account",
    "catalog",
    "communications",
    "discussions",
    "gradebook",
    "learner-dashboard",
    "ora-grading",
    "profile",
]

HEADER_DESKTOP_SLOT_ID = "org.openedx.frontend.layout.header_desktop.v1"
HEADER_MOBILE_SLOT_ID = "org.openedx.frontend.layout.header_mobile.v1"

# Wrap, not Hide + Insert: the host MFE passes the header props (logo, menus,
# user) only to the slot's default content, so a wrapper gets that element
# with its props. CobaltDesktopHeader renders it as is when
# COBALT_ENABLE_HEADER is off; an inserted widget would get no props and the
# Open edX header would render empty.
HEADER_DESKTOP_SLOT_CONFIG = """
{
    op: PLUGIN_OPERATIONS.Wrap,
    widgetId: 'default_contents',
    wrapper: CobaltDesktopHeader,
},
"""

for mfe in COBALT_HEADER_MFES:
    # 1. Delivery: copy the header component into the MFE source tree. Uses a
    #    distinct /tmp path so it does not collide with the footer's ADD.
    hooks.Filters.ENV_PATCHES.add_item(
        (
            f"mfe-dockerfile-pre-npm-build-{mfe}",
            "ADD --keep-git-dir=true "
            + COBALT_REPO
            + "#{{ COBALT_GIT_REF }} /tmp/tutor-contrib-cobalt-header\n"
            + "RUN cp -r /tmp/tutor-contrib-cobalt-header/frontend/cobalt-header "
            + "src/cobalt-header\n"
            + _platform_copy("/tmp/tutor-contrib-cobalt-header"),
        )
    )
    # 2. Definition: bring CobaltDesktopHeader into env.config.jsx scope.
    hooks.Filters.ENV_PATCHES.add_item(
        (
            f"mfe-env-config-runtime-definitions-{mfe}",
            "const CobaltDesktopHeader = require('./src/cobalt-header').default;",
        )
    )
    # 3. Wiring: register the desktop and mobile header slots for this MFE.
    #    Both get the same wrapper: with COBALT_ENABLE_HEADER off it renders
    #    the slot's own Open edX header (desktop or mobile).
    PLUGIN_SLOTS.add_items(
        [
            (mfe, HEADER_DESKTOP_SLOT_ID, HEADER_DESKTOP_SLOT_CONFIG),
            (mfe, HEADER_MOBILE_SLOT_ID, HEADER_DESKTOP_SLOT_CONFIG),
        ]
    )

# Learning MFE: same Cobalt chrome, keeping what LearningHeader needs (course
# lockup, Help link, showUserDropdown). The slot is defined by
# frontend-app-learning (src/plugin-slots/HeaderSlot), which passes courseOrg,
# courseNumber, courseTitle and showUserDropdown as plugin props.
HEADER_LEARNING_MFE = "learning"
HEADER_LEARNING_SLOT_ID = "org.openedx.frontend.layout.header_learning.v1"

HEADER_LEARNING_SLOT_CONFIG = """
{
    op: PLUGIN_OPERATIONS.Hide,
    widgetId: 'default_contents',
},
{
    op: PLUGIN_OPERATIONS.Insert,
    widget: {
        id: 'cobalt_learning_header',
        type: DIRECT_PLUGIN,
        RenderWidget: CobaltLearningHeader,
    },
},
"""

hooks.Filters.ENV_PATCHES.add_items(
    [
        (
            f"mfe-dockerfile-pre-npm-build-{HEADER_LEARNING_MFE}",
            "ADD --keep-git-dir=true "
            + COBALT_REPO
            + "#{{ COBALT_GIT_REF }} /tmp/tutor-contrib-cobalt-header\n"
            + "RUN cp -r /tmp/tutor-contrib-cobalt-header/frontend/cobalt-header "
            + "src/cobalt-header\n"
            + _platform_copy("/tmp/tutor-contrib-cobalt-header"),
        ),
        (
            f"mfe-env-config-runtime-definitions-{HEADER_LEARNING_MFE}",
            "const CobaltLearningHeader = "
            + "require('./src/cobalt-header').CobaltLearningHeader;",
        ),
    ]
)
PLUGIN_SLOTS.add_item(
    (HEADER_LEARNING_MFE, HEADER_LEARNING_SLOT_ID, HEADER_LEARNING_SLOT_CONFIG)
)

# Enable the header by default. Tenants can set
# MFE_CONFIG["COBALT_ENABLE_HEADER"] = False to fall back to the default
# Open edX desktop header without rebuilding.
hooks.Filters.ENV_PATCHES.add_items(
    [
        (
            "openedx-lms-development-settings",
            'MFE_CONFIG["COBALT_ENABLE_HEADER"] = True',
        ),
        (
            "openedx-lms-production-settings",
            'MFE_CONFIG["COBALT_ENABLE_HEADER"] = True',
        ),
    ]
)


########################################
# LEGACY HEADER (Django/Mako)
########################################
#
# Same approach as the legacy footer: a Mako header (legacy/header/header.html)
# that reads the SAME COBALT_HEADER_* MFE_CONFIG keys and renders the same
# markup as the React header, so legacy Django pages match the MFEs.
#
# Delegation, not replacement: every header/header.html in the image (core and
# every theme) is renamed to header/header-original.html in place, and ours
# takes its name. When COBALT_ENABLE_HEADER is off, ours includes
# header/header-original.html, resolved through the theme lookup exactly like
# header/header.html would have been without this plugin.
#
# Its own temporary folder, so it does not depend on the order of the
# "openedx-dockerfile" patches (the footer uses another one).
hooks.Filters.ENV_PATCHES.add_item(
    (
        "openedx-dockerfile",
        "ADD --keep-git-dir=true "
        + COBALT_REPO
        + "#{{ COBALT_GIT_REF }} /tmp/tutor-contrib-cobalt-legacy-header\n"
        + "RUN for f in /openedx/edx-platform/lms/templates/header/header.html "
        + "$(find /openedx/themes -path '*/lms/templates/header/header.html' 2>/dev/null); do \\\n"
        + "      d=$(dirname \"$f\"); \\\n"
        + "      [ -e \"$d/header-original.html\" ] || mv \"$f\" \"$d/header-original.html\"; \\\n"
        + "      cp /tmp/tutor-contrib-cobalt-legacy-header/legacy/header/header.html \"$f\"; \\\n"
        + "    done",
    )
)

########################################
# FRONTEND-BASE SITE (Verawood+)
########################################

# tutor-mfe 22 builds one frontend-base "site" (shell + apps such as
# instructor-dashboard) besides the legacy MFEs. The site does not read FPF
# slots, so Cobalt ships there as its own frontend-base app (frontend/cobalt-app)
# that REPLACEs the shell's desktop header and footer layouts.
#
# These patches have no consumer, and so change nothing, where there is no site:
# tutor-mfe 21 (Ulmo) has no site build, and tutor-mfe 22 only builds it when
# some frontend-base app is enabled.
#
# 1. Delivery: same idea as the legacy MFEs. install-site.sh copies the app,
#    the site-compatible components and the frontend-base platform layer into
#    the site source tree. Only the production build ("site-prod" stage) runs
#    this patch, so the app is registered with the *-production config patches
#    below: the dev site (tutor dev) has no src/cobalt.
hooks.Filters.ENV_PATCHES.add_items(
    [
        (
            "mfe-dockerfile-pre-npm-build-site",
            "ADD --keep-git-dir=true "
            + COBALT_REPO
            + "#{{ COBALT_GIT_REF }} /tmp/tutor-contrib-cobalt-site\n"
            + "RUN sh /tmp/tutor-contrib-cobalt-site/frontend/install-site.sh "
            + "src/cobalt",
        ),
        # 2. Wiring: register the app in site.config.build.tsx. headerApp and
        #    footerApp come first in siteConfig.apps, so the widgets our
        #    REPLACE operations target already exist.
        (
            "mfe-site-config-imports-production",
            "import { cobaltApp } from './src/cobalt/cobalt-app';",
        ),
        (
            "mfe-site-config-production",
            "addApp(siteConfig, cobaltApp);",
        ),
    ]
)
