/* 最新消息：從 Google 試算表（發佈為 CSV）讀取，PDF 放在 docs/ 資料夾
 *
 * 試算表欄位（第一列標題需完全一致）：
 *   日期 | 標題 | 標籤 | 檔案名稱
 * - 日期：2025/10/20 或 2025-10-20
 * - 標籤：可填多個，用逗號或頓號分隔，例如「新聞報導、新計畫」
 * - 檔案名稱：docs/ 資料夾裡的 PDF 檔名，例如 2025-10-notice.pdf（可留空）
 *
 * 標籤與顏色固定寫在下方 TAG_COLORS；試算表的標籤要跟這裡的名稱一致。
 */
(function () {
  var SHEET_CSV_URL =
    "https://script.google.com/macros/s/AKfycbxqQeDTGqVZIEVPL8-h_MhB7UORxAJGZpV9wtPAOiNZZT5zqAh7Va8Hq42qIyOef2K_bw/exec";
  var DOCS_DIR = "docs/"; // PDF 放的資料夾
  var TAG_COLORS = {
    新聞報導: "#09581a",
    新計畫: "#305c83",
    旅行紀錄: "#8d6e2f",
    徵才資訊: "#4a4949",
    聲明: "#e6e6e6",
  };
  var TAG_DEFAULT = "#E8D3A3"; // 試算表填了未列出的標籤時用這個顏色

  var box = document.querySelector("[data-news]");
  if (!box) return;

  function parseCSV(text) {
    var rows = [],
      row = [],
      cur = "",
      q = false,
      i,
      c;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) {
        if (c === '"') {
          if (text[i + 1] === '"') {
            cur += '"';
            i++;
          } else q = false;
        } else cur += c;
      } else if (c === '"') q = true;
      else if (c === ",") {
        row.push(cur);
        cur = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cur);
        rows.push(row);
        row = [];
        cur = "";
      } else cur += c;
    }
    if (cur || row.length) {
      row.push(cur);
      rows.push(row);
    }
    return rows;
  }

  function normDate(s) {
    var m = String(s)
      .trim()
      .match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    if (!m) return null;
    return {
      y: m[1],
      text: m[1] + "." + ("0" + m[2]).slice(-2) + "." + ("0" + m[3]).slice(-2),
    };
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function isLight(hex) {
    var n = parseInt(hex.replace("#", ""), 16);
    return (
      0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 170
    );
  }

  function rowEl(it) {
    var a = el(it.file ? "a" : "div", "news-row" + (it.isPin ? " pinned" : ""));
    if (it.file) {
      a.href = DOCS_DIR + encodeURIComponent(it.file);
      a.target = "_blank";
      a.rel = "noopener";
    }
    a.appendChild(el("span", "d", it.date.text));
    var t = el("span", "t");
    if (it.isPin) {
      var pin = el("span", "pin-icon");
      pin.setAttribute("title", "釘選");
      pin.setAttribute("aria-label", "釘選");
      pin.innerHTML =
        '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M16 3l5 5-2 .5-3.5 3.5.5 4-2 2-3.5-3.5L5 21l-2-2 5.5-6L5 9.5l2-2 4 .5L14.5 4.5z"/></svg>';
      t.appendChild(pin);
    }
    t.appendChild(document.createTextNode(it.title));
    a.appendChild(t);
    var tags = el("span", "tags");
    it.tags.forEach(function (t) {
      var span = el("span", "tag", t);
      var col = TAG_COLORS[t] || TAG_DEFAULT;
      span.style.background = col;
      span.style.color = isLight(col) ? "#222" : "#fff";
      tags.appendChild(span);
    });
    a.appendChild(tags);
    return a;
  }

  var limit = parseInt(box.getAttribute("data-limit"), 10) || 0;
  var select = document.querySelector("[data-news-year]");

  function render(items) {
    box.querySelectorAll(".news-row, .news-empty").forEach(function (r) {
      r.remove();
    });
    var list = items;
    if (select && select.value)
      list = items.filter(function (it) {
        return it.date.y === select.value;
      });
    if (limit) list = list.slice(0, limit);
    if (!list.length) box.appendChild(el("p", "news-empty", "目前沒有消息"));
    list.forEach(function (it) {
      box.appendChild(rowEl(it));
    });
  }

  fetch(SHEET_CSV_URL)
    .then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    })
    .then(function (text) {
      var rows = parseCSV(text);
      var head = rows.shift().map(function (h) {
        return h.trim();
      });
      var ix = {
        d: head.indexOf("日期"),
        t: head.indexOf("標題"),
        g: head.indexOf("標籤"),
        f: head.indexOf("檔案名稱"),
        p: head.findIndex(function (h) {
          return h.indexOf("釘選") === 0; // 「釘選」或「釘選(最多三個)」都可以
        }),
      };
      var items = [];
      rows.forEach(function (r) {
        var date = normDate(r[ix.d] || "");
        var title = (r[ix.t] || "").trim();
        if (!date || !title) return;
        items.push({
          date: date,
          title: title,
          tags: (r[ix.g] || "")
            .split(/[,，、]/)
            .map(function (s) {
              return s.trim();
            })
            .filter(Boolean),
          file: (r[ix.f] || "").trim(),
          pinned:
            ix.p >= 0 && /^(true|1|是|v|✓|✔)$/i.test((r[ix.p] || "").trim()),
        });
      });
      items.sort(function (a, b) {
        return a.date.text < b.date.text ? 1 : -1;
      });
      // 釘選（最多 3 則，取日期最新的）排在最前面，其餘照日期排序
      var pins = items
        .filter(function (it) {
          return it.pinned;
        })
        .slice(0, 3);
      pins.forEach(function (it) {
        it.isPin = true;
      });
      items = pins.concat(
        items.filter(function (it) {
          return pins.indexOf(it) < 0;
        }),
      );

      if (select) {
        var years = [];
        items.forEach(function (it) {
          if (years.indexOf(it.date.y) < 0) years.push(it.date.y);
        });
        select.innerHTML = "";
        years.forEach(function (y) {
          var o = el("option", null, y);
          o.value = y;
          select.appendChild(o);
        });
        select.addEventListener("change", function () {
          render(items);
        });
      }
      render(items);
    })
    .catch(function (err) {
      box.querySelectorAll(".news-empty").forEach(function (r) {
        r.textContent = "讀取失敗，請稍後再試";
      });
      console.error("[news] 讀取試算表失敗：", err);
    });
})();
