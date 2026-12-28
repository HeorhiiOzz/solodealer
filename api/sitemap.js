module.exports=async(req,res)=>{
  if(req.method!=='GET') return res.status(405).end('Method not allowed');
  const body='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://solodealer.store/</loc></url>\n</urlset>';
  res.setHeader('Content-Type','application/xml; charset=utf-8');
  res.setHeader('Cache-Control','public, max-age=0, s-maxage=3600');
  return res.status(200).send(body);
};
