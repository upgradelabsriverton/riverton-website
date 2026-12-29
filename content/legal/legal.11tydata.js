// Legal templates. Blanks (legal business name etc.) are filled from the center file.
export default { layout: "layouts/legal.njk", eleventyComputed: { permalink: (d) => `/${d.slug || d.page.fileSlug}/` } };
