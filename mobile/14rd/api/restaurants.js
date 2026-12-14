const { SERVICES, fetchRows } = require("../lib/data");

module.exports = async (req, res) => {
  try {
    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).json(await fetchRows(SERVICES.restaurants));
  } catch (err) {
    console.error("Open API error:", err.message);
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "데이터를 불러오지 못했습니다." });
  }
};
