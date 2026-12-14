const { photosOrEmpty } = require("../lib/data");

module.exports = async (req, res) => {
  try {
    const photos = await photosOrEmpty();
    res.setHeader("Cache-Control", "s-maxage=86400, stale-while-revalidate=604800");
    res.status(200).json({ photos });
  } catch (err) {
    console.error("Photo API error:", err.message);
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "사진을 불러오지 못했습니다." });
  }
};
