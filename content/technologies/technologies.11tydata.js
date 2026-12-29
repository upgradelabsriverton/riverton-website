// Technology pages render only if the center lists the technology_key in services_offered.
export default {
  layout: "layouts/technology.njk",
  eleventyComputed: {
    permalink: (d) =>
      d.publish === false || !d.site.center.services_offered.includes(d.technology_key || d.page.fileSlug) ? false : `/technologies/${d.slug || d.page.fileSlug}/`,
    eleventyExcludeFromCollections: () => false,
  },
};
