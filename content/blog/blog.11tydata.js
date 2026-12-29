// Blog posts: /blog/<slug>/. A center can hide a post with `publish: false`, or hide specific
// posts for itself by listing slugs in its center file under "hidden_posts".
export default {
  layout: "layouts/post.njk",
  eleventyComputed: {
    permalink: (d) =>
      d.publish === false || (d.site.center.hidden_posts || []).includes(d.slug || d.page.fileSlug) ? false : `/blog/${d.slug || d.page.fileSlug}/`,
  },
};
