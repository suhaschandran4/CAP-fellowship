/* CAP Fellowship Hub V5.3: small browser tools (downloads, calendar file, zip, QR, CSV). No outside services. */
(function (root) {
  "use strict";
  function download(name, content, mime) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 500);
  }

  // ---------------- calendar (.ics) ----------------
  const esc = (t) => String(t || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  function fold(line) {
    const out = [];
    let cur = "";
    for (const ch of line) {
      if (new TextEncoder().encode(cur + ch).length > 74) {
        out.push(cur);
        cur = " " + ch;
      } else cur += ch;
    }
    out.push(cur);
    return out.join("\r\n");
  }
  function slotTimes(slot) {
    const s = String(slot || "");
    let m = s.match(/(\d{1,2})[:.](\d{2})\s*(?:–|-|to)\s*(\d{1,2})[:.](\d{2})/);
    if (m) return [m[1].padStart(2, "0") + m[2], m[3].padStart(2, "0") + m[4]];
    m = s.match(/(\d{1,2})[:.](\d{2})/);
    if (m) {
      const h = Number(m[1]),
        end = String(Math.min(h + 1, 23)).padStart(2, "0") + m[2];
      return [String(h).padStart(2, "0") + m[2], end];
    }
    return null;
  }
  function ics(sessions, opts = {}) {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//St Johns Medical College//CAP Fellowship Hub 5.3//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:" + esc(opts.name || "CAP Fellowship"),
      "X-WR-TIMEZONE:Asia/Kolkata",
      "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
      "BEGIN:VTIMEZONE",
      "TZID:Asia/Kolkata",
      "BEGIN:STANDARD",
      "DTSTART:19700101T000000",
      "TZOFFSETFROM:+0530",
      "TZOFFSETTO:+0530",
      "TZNAME:IST",
      "END:STANDARD",
      "END:VTIMEZONE",
    ];
    for (const x of sessions) {
      const d = x.date.replace(/-/g, "");
      const t = slotTimes(x.slot);
      const reading = (opts.readings || []).filter((r) => r.sessionId === x.id).map((r) => r.title + (r.url ? " " + r.url : ""));
      const desc = [
        x.lead ? "Lead: " + x.lead : "",
        x.presenter ? "Presenter: " + x.presenter : "",
        x.note || "",
        reading.length ? "Reading: " + reading.join("; ") : "",
        opts.site ? "Hub: " + opts.site : "",
      ]
        .filter(Boolean)
        .join("\n");
      const ev = ["BEGIN:VEVENT", "UID:" + x.id + "@cap-fellowship-stjohns", "DTSTAMP:" + stamp];
      if (t) ev.push("DTSTART;TZID=Asia/Kolkata:" + d + "T" + t[0] + "00", "DTEND;TZID=Asia/Kolkata:" + d + "T" + t[1] + "00");
      else {
        const next = new Date(x.date + "T00:00:00Z");
        next.setUTCDate(next.getUTCDate() + 1);
        ev.push("DTSTART;VALUE=DATE:" + d, "DTEND;VALUE=DATE:" + next.toISOString().slice(0, 10).replace(/-/g, ""));
      }
      const summary =
        (x.state === "Cancelled" ? "Cancelled: " : ["Holiday / replaced", "No teaching / shadowing"].includes(x.state) ? "No session: " : "") +
        x.title;
      ev.push("SUMMARY:" + esc(summary));
      if (desc) ev.push("DESCRIPTION:" + esc(desc));
      if (x.education && x.education.location) ev.push("LOCATION:" + esc(x.education.location));
      ev.push("STATUS:" + (x.state === "Cancelled" ? "CANCELLED" : "CONFIRMED"), "END:VEVENT");
      lines.push(...ev);
    }
    lines.push("END:VCALENDAR");
    return lines.map(fold).join("\r\n") + "\r\n";
  }

  // ---------------- zip (stored, no compression) ----------------
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function zip(files) {
    const enc = new TextEncoder();
    const parts = [],
      central = [];
    let offset = 0;
    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    for (const f of files) {
      const name = enc.encode(f.name);
      const data = typeof f.data === "string" ? enc.encode(f.data) : f.data;
      const crc = crc32(data);
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true);
      local.setUint16(8, 0, true);
      local.setUint16(10, dosTime, true);
      local.setUint16(12, dosDate, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, data.length, true);
      local.setUint32(22, data.length, true);
      local.setUint16(26, name.length, true);
      local.setUint16(28, 0, true);
      parts.push(new Uint8Array(local.buffer), name, data);
      const cen = new DataView(new ArrayBuffer(46));
      cen.setUint32(0, 0x02014b50, true);
      cen.setUint16(4, 20, true);
      cen.setUint16(6, 20, true);
      cen.setUint16(8, 0x0800, true);
      cen.setUint16(10, 0, true);
      cen.setUint16(12, dosTime, true);
      cen.setUint16(14, dosDate, true);
      cen.setUint32(16, crc, true);
      cen.setUint32(20, data.length, true);
      cen.setUint32(24, data.length, true);
      cen.setUint16(28, name.length, true);
      cen.setUint32(42, offset, true);
      central.push(new Uint8Array(cen.buffer), name);
      offset += 30 + name.length + data.length;
    }
    const size = central.reduce((n, p) => n + p.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, size, true);
    end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: "application/zip" });
  }

  // ---------------- QR code (MIT-licensed qrcode-generator by Kazuhiko Arase) ----------------
  function qrSvg(textValue, cell = 4) {
    if (typeof root.qrcode !== "function") return "";
    const q = root.qrcode(0, "M");
    q.addData(textValue);
    q.make();
    return q.createSvgTag({ cellSize: cell, margin: 2, scalable: true });
  }

  // ---------------- CSV ----------------
  function csv(rows) {
    return rows.map((r) => r.map((c) => '"' + String(c ?? "").replace(/"/g, '""') + '"').join(",")).join("\r\n");
  }

  root.CAP_TOOLS = { download, ics, slotTimes, zip, crc32, qrSvg, csv };
})(typeof globalThis !== "undefined" ? globalThis : this);
