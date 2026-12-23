import PropTypes from "prop-types";
import { getCobaltConfig } from "../cobalt-platform";

// Tenant HTML around the catalog home courses list, like bragi's
// home_features_html / home_text_bottom_html. Like footer_override, it is the
// tenant's own HTML, rendered as is (not sanitized): class, style and <style>
// pass through; <script> tags do not run. Empty or unset: nothing renders.
const CobaltHomeHtml = ({ configKey, className }) => {
  const html = getCobaltConfig()[configKey];
  if (typeof html !== "string" || !html.trim()) {
    return null;
  }

  return (
    <div
      className={className}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

CobaltHomeHtml.propTypes = {
  configKey: PropTypes.string.isRequired,
  className: PropTypes.string.isRequired,
};

export const CobaltHomeCoursesTop = () => (
  <CobaltHomeHtml
    configKey="COBALT_HOME_COURSES_TOP_HTML"
    className="cobalt-home-courses-top"
  />
);

export const CobaltHomeCoursesBottom = () => (
  <CobaltHomeHtml
    configKey="COBALT_HOME_COURSES_BOTTOM_HTML"
    className="cobalt-home-courses-bottom"
  />
);
