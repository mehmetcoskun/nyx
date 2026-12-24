<p align="center"><img src="frontend/public/logo.png" alt="nyx" width="160"></p>

<p align="center"><a href="README.md">English</a> · Türkçe</p>

Nyx, Claude Code ve Codex için kalıcı hafızadır. Kuralların, kararların, projelerin ve oturumların düz Markdown notları olarak senin kasanda durur. Her oturumun başında ajana ne bilmesi gerektiğini, her mesajda da ilgili notları verir. Ajan kurallarını çiğnerse işi bitirmeden durdurur.

Sunucu yok, hesap yok. Notlar senin klasöründe, arama dizini yerel SQLite'ta.

## Neler yapar

- **Hafıza:** Kurallar, kararlar, kişiler, projeler, görevler ve oturum özetleri. Ajan hangi projenin klasöründe açılırsa o projenin notu gelir.
- **Kanıt denetçisi:** Kurala `--forbid` deseni eklersen ajanın o turda çalıştırdığı komutlara ve yazdığı dosyalara bakar, çiğnenmişse durdurur.
- **Yakala:** Bağlantı, metin, PDF, görsel ya da ses kaydını özetler, onayına koyar.
- **Rüya:** Son günlerde ajanlara yazdıklarını okur, tekrar eden isteklerinden kural ve karar önerir.
- **Görme ve duyma:** Görseli, sesi, videoyu, PDF'i okuyup içinde ne olduğunu yazar.
- **Köprü:** ChatGPT ya da Gemini'ye yüklenecek hafıza özeti hazırlar, cevaplarını geri alır.
- **Stüdyo:** Marka renkleriyle görsel, başlığı birebir basılmış kapak, alt yazılı kısa video ve three.js 3B sahne üretir.
- **Web sayfası:** Onay kuyruğu, notlar, görevler, oturumlar, kullanım ve durum tek yerde.

## Kurulum

macOS, Linux ve Windows'ta çalışır. Gerekenler: [Bun](https://bun.sh). Video için `ffmpeg`, yerel konuşma okuma için `whisper-cli` isteğe bağlı.

```sh
git clone <bu-depo> nyx
cd nyx
bun install
bun install --cwd backend
bun install --cwd frontend
bun backend/src/cli.ts setup            # ~/Nyx kasasını ve nyx komutunu kurar
nyx connect claude --dry-run            # ne yazılacağını gösterir
nyx connect claude                      # ~/.claude/settings.json içine hook ekler (eski hali yanına yedeklenir)
nyx connect codex                       # ~/.codex/hooks.json
nyx doctor                              # her şey yerinde mi
```

Yapay zekâ kullanan özellikler (özet, rüya, görme, stüdyo) için `backend/.env` dosyasına OpenRouter anahtarı girilir:

```sh
cp backend/.env.example backend/.env    # OPENROUTER_API_KEY=...
```

Modeller `NYX_TEXT_MODEL`, `NYX_DREAM_MODEL`, `NYX_MEDIA_MODEL`, `NYX_IMAGE_MODEL`, `NYX_PLAN_MODEL`, `NYX_SCENE_MODEL` ile değiştirilebilir. Yerel whisper modeli için `NYX_WHISPER_MODEL`.

İsteğe bağlı: `skills/` içindeki beceriler `~/.claude/skills/` altına kopyalanırsa Claude Nyx'i daha iyi kullanır.

Windows'ta `setup`, `nyx.exe` adında yaklaşık 90 MB'lık bir başlatıcı derler; Git Bash, PowerShell ve cmd'de aynı komutlar çalışır. `bun run check` şimdilik yalnız macOS ve Linux'ta çalışır.

Bağlantıyı kaldırmak için `nyx connect claude --remove`; yalnız Nyx'in eklediği satırlar silinir.

## Kullanım

Çoğu zaman bir şey yazmana gerek yok; ajana "bunu kural olarak kaydet", "Nyx'te ara" demen yeter. Sık kullanılanlar:

```sh
nyx web                       # sayfayı aç
nyx save --type rule --title "..." --body "..."
nyx search "kelimeler"
nyx task add "..."
nyx capture <bağlantı|dosya>
nyx dream --days 7
nyx look <dosya|bağlantı>
nyx bridge --copy
nyx image "..." · nyx cover "..." · nyx video "..." · nyx scene "..."
nyx update                    # güncelle (nyx update --rollback geri döner)
```

Tüm komutlar: `nyx help`.

## Kasa

```
~/Nyx/
  rules.md      her oturumda geçerli kurallar
  me.md         senin hakkında
  projects/     proje notları (dir: ile klasöre bağlanır)
  rules/ decisions/ people/ notes/ sources/ sessions/ tasks/
  inbox/        onay bekleyenler
```

Notlar Obsidian ya da herhangi bir editörle açılabilir. `private: true` olan not ajana gitmez.

## Geliştirme

```sh
bun run check                 # tip, lint, biçim, test (sheriff)
cd backend && bunx vitest run
```

Testler gerçek ayar dosyalarına dokunmaz; `NYX_CONFIG_DIR`, `NYX_BIN_DIR`, `CLAUDE_CONFIG_DIR` ve `CODEX_HOME` ile deneme klasörüne yönlenir.
