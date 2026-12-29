// Shared pages: /<slug>/. Set `publish: false` in a page's front matter to leave it out.
export default {
  layout: "layouts/page.njk",
  eleventyComputed: {
    permalink: (d) => (d.publish === false ? false : d.url_path || `/${d.slug || d.page.fileSlug}/`),
  },
};
