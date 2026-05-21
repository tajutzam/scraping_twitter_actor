import { Actor } from 'apify';
import { CheerioCrawler } from 'crawlee';

await Actor.init();

const input = await Actor.getInput();
const { startUrls = [
    "https://news.detik.com/berita/d-7150000/contoh-berita-detik" 
] } = input || {};

if (startUrls.length === 0) {
    await Actor.fail('Input tidak valid: startUrls tidak boleh kosong.');
}

const crawler = new CheerioCrawler({
    // Menambahkan User-Agent standar agar request terlihat natural
    requestHandler: async ({ $, request }) => {
        console.log(`Sedang memproses artikel: ${request.url}`);

        // 1. Ekstraksi Judul Berita
        // Detik biasanya menggunakan h1 dengan class "detail__title" atau "title"
        const title = $('.detail__title, .detail__header h1, h1.title').text().trim();

        // 2. Ekstraksi Tanggal & Waktu Rilis
        const dateStr = $('.detail__date, .detail__header .date').text().trim();

        const author = $('.detail__author, .detail__header .author').text().trim().replace(' - detikNews', '');

        const $bodyText = $('.detail__body-text, .detail__body');
        
        // Hapus elemen sisipan seperti "Baca juga:" atau "Video rekomendasi" agar kontennya bersih
        $bodyText.find('.embed, .link-sisipan, .paragraf-sisipan, script, style').remove();
        
        const content = $bodyText.text()
            .replace(/\s+/g, ' ') // Membersihkan spasi ganda dan baris baru yang berantakan
            .trim();

        // 5. Ekstraksi URL Gambar Utama
        const imageUrl = $('.detail__media-image img, .detail__pic img').attr('src') || null;

        // Validasi minimal ada judul dan isi konten sebelum disimpan
        if (title && content) {
            await Actor.pushData({
                scraped_at: new Date().toISOString(),
                url: request.url,
                title,
                date: dateStr,
                author,
                content,
                image_url: imageUrl
            });

            console.log(`✅ Berhasil menyimpan berita: "${title.substring(0, 40)}..."`);
        } else {
            console.log(`⚠️ Gagal mengekstrak struktur artikel untuk: ${request.url}. Struktur HTML mungkin berbeda (misal: halaman video/foto).`);
        }
    },

    failedRequestHandler({ request }) {
        console.error(`Gagal memuat halaman Detik: ${request.url}`);
    },
});

await crawler.run(startUrls);

await Actor.exit();