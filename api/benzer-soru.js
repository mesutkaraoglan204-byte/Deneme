export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Sadece POST isteği kabul edilir.' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(500).json({ error: 'Vercel üzerinde GEMINI_API_KEY tanımlı değil.' });
  }

  try {
    const { imageBase64, soruNo } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'PDF sayfası görüntüsü alınamadı.' });
    }

    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const prompt = `Ekteki sınav sayfasındaki ${soruNo ? soruNo + '. soruyu' : 'soruyu'} incele. Aynı kazanımda, sayıları ve kurguyu değiştirerek ÖSYM tarzında 1 adet benzer soru ve 5 şıkkını (A-E) yaz. En alta 2 cümlelik kısa çözüm ve doğru cevabı ekle.`;

    const domain = ['generativelanguage', 'googleapis', 'com'].join('.');
    const url = `https://${domain}/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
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
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'Google API reddetti.' });
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Soru üretilemedi.';
    return res.status(200).json({ result: text });
  } catch (error) {
    const detay = error.cause ? `${error.message} (${error.cause.code || error.cause.message})` : error.message;
    return res.status(500).json({ error: 'Bağlantı detayı: ' + detay });
  }
}
