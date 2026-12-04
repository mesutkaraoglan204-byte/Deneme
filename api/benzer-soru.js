export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Sadece POST isteği kabul edilir.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Vercel üzerinde GEMINI_API_KEY tanımlı değil.' });
  }

  try {
    const { imageBase64, soruNo, sinavTuru } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'PDF sayfası görüntüsü alınamadı.' });
    }

    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const prompt = `Sen uzman bir ${sinavTuru || 'ÖABT / TYT-AYT'} öğretmenisin. 
Ekteki sınav sayfası görüntüsünü incele. ${soruNo ? `Özellikle ${soruNo}. soruya odaklan.` : 'Sayfadaki soruyu incele.'}
Bu sorunun ölçtüğü kazanımı ve zorluk seviyesini koruyarak; sayıları, kurguyu ve ifadeleri değiştirip ÖSYM tarzında yepyeni bir **benzer soru** üret.
Çıktıyı şu formatta ver:
1. **Benzer Soru:** (Soruyu ve 5 şıkkını A, B, C, D, E şeklinde net yaz)
2. **Çözüm ve Doğru Cevap:** (Kısa çözüm ve doğru şık)`;

    const response = await fetch(
      `https://googleapis.com{apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inlineData: { mimeType: 'image/jpeg', data: base64Data } }
              ]
            }
          ]
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'API hatası.' });
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Soru üretilemedi.';
    return res.status(200).json({ result: text });
  } catch (error) {
    return res.status(500).json({ error: 'Sunucu hatası: ' + error.message });
  }
}
