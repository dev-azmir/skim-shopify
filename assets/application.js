(function () {
  "use strict";

  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");

  const OPEN_DELAY = 150;
  const SWITCH_DELAY = 350;
  const CLOSE_DELAY = 450;
  const ACCORDION_DELAY = 200;
  const ACCORDION_CLOSE_DELAY = 350;
  const ACCORDION_ANIMATION = 380;

  function el(tag, attrs, ...kids) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(function ([key, value]) {
      if (value === null || value === undefined || value === false) return;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else node.setAttribute(key, value === true ? "" : value);
    });
    kids.flat().forEach(function (kid) {
      if (kid) node.append(kid);
    });
    return node;
  }

  const root = (window.Shopify && Shopify.routes && Shopify.routes.root) || "/";
  function href(url) {
    if (!url) return "#";
    return url.charAt(0) === "/" ? root + url.slice(1) : url;
  }

  function linkLabel(link) {
    const isSale = /%|sale|deal/i.test(link.badge || "");
    return el(
      "span",
      { class: "mm-label" },
      link.swatch &&
        el("span", {
          class: "mm-swatch",
          style: "--swatch:" + link.swatch,
          "aria-hidden": "true",
        }),
      el("span", { class: "mm-label__text", text: link.title }),
      link.badge &&
        el("span", {
          class: "mm-badge" + (isSale ? " mm-badge--sale" : ""),
          text: link.badge,
        }),
    );
  }

  function promosOf(item) {
    if (Array.isArray(item.promos)) return item.promos;
    return item.promo ? [item.promo] : [];
  }

  function buildPromo(promo, fallbackUrl, index) {
    return el(
      "a",
      {
        href: href(promo.url || fallbackUrl),
        class: "mega-promo",
        style: "--i:" + index,
      },
      el(
        "div",
        { class: "mega-promo__media" },
        promo.image &&
          el("img", {
            src: promo.image,
            alt: promo.title || "",
            loading: "lazy",
            width: 600,
            height: 750,
          }),
        promo.tag && el("span", { class: "mega-promo__tag", text: promo.tag }),
      ),
      el(
        "div",
        { class: "mega-promo__body" },
        promo.title &&
          el("span", { class: "mega-promo__title", text: promo.title }),
        promo.text &&
          el("span", { class: "mega-promo__text", text: promo.text }),
        el(
          "span",
          { class: "mega-promo__cta" },
          promo.cta || "Shop now",
          el("span", { class: "mm-arrow", "aria-hidden": "true", text: "→" }),
        ),
      ),
    );
  }

  function hasChildren(link, level, maxDepth) {
    return (
      Array.isArray(link.children) &&
      link.children.length > 0 &&
      level < maxDepth
    );
  }

  function buildList(links, level, maxDepth) {
    return el(
      "ul",
      { class: "mega-list", "data-level": level, role: "list" },
      links.map(function (link) {
        const parent = hasChildren(link, level, maxDepth);
        return el(
          "li",
          {
            class:
              "mega-list__item" + (parent ? " mega-list__item--parent" : ""),
          },
          el(
            "a",
            {
              href: href(link.url),
              class: "mega-list__link",
              "aria-haspopup": parent ? "true" : null,
              "aria-expanded": parent ? "false" : null,
            },
            linkLabel(link),
            parent &&
              el("span", {
                class: "mega-list__chevron",
                "aria-hidden": "true",
              }),
          ),
          parent &&
            el(
              "div",
              { class: "mega-acc" },
              el(
                "div",
                { class: "mega-acc__inner" },
                el("a", {
                  href: href(link.url),
                  class: "mega-acc__all",
                  text: "All " + link.title,
                }),
                buildList(link.children, level + 1, maxDepth),
              ),
            ),
        );
      }),
    );
  }

  function buildPanel(item, id, maxDepth, footerText) {
    const primary = item.primary || [];
    const columns = item.columns || [];
    const promos = promosOf(item);
    let i = 0;

    return el(
      "div",
      { class: "mega-menu", id: id },
      el(
        "div",
        { class: "container mega-menu__inner" },
        el(
          "div",
          { class: "mega-menu__links" },

          primary.length &&
            el(
              "ul",
              {
                class: "mega-menu__col mega-menu__col--primary",
                role: "list",
                style: "--i:" + i++,
              },
              primary.map(function (link) {
                return el(
                  "li",
                  {},
                  el(
                    "a",
                    { href: href(link.url), class: "mega-menu__primary-link" },
                    linkLabel(link),
                    el("span", {
                      class: "mm-arrow",
                      "aria-hidden": "true",
                      text: "→",
                    }),
                  ),
                );
              }),
            ),

          columns.map(function (col) {
            return el(
              "div",
              { class: "mega-menu__col", style: "--i:" + i++ },
              col.url
                ? el("a", {
                    href: href(col.url),
                    class: "mega-menu__heading",
                    text: col.title,
                  })
                : el("span", { class: "mega-menu__heading", text: col.title }),
              buildList(col.links || [], 3, maxDepth),
            );
          }),
        ),

        promos.length &&
          el(
            "div",
            { class: "mega-menu__promos" },
            promos.slice(0, 2).map(function (promo) {
              return buildPromo(promo, item.url, i++);
            }),
          ),
      ),

      el(
        "div",
        { class: "mega-menu__footer" },
        el(
          "div",
          { class: "container mega-menu__footer-inner" },
          el(
            "a",
            { href: href(item.url), class: "mega-menu__all" },
            "View all " + item.title,
            el("span", { class: "mm-arrow", "aria-hidden": "true", text: "→" }),
          ),
          footerText &&
            el("span", { class: "mega-menu__perks", text: footerText }),
        ),
      ),
    );
  }

  function buildDesktop(list, data, maxDepth, footerText) {
    const here = location.pathname.replace(/\/$/, "");

    data.forEach(function (item, i) {
      const id = "MegaMenu-" + (i + 1);
      const hasPanel =
        (item.primary && item.primary.length) ||
        (item.columns && item.columns.length) ||
        promosOf(item).length;
      const active = containsUrl(item, here);

      list.append(
        el(
          "li",
          {
            class: "mega-nav__item",
            "data-mega-item": hasPanel ? true : null,
            "data-block-id": item.id,
          },
          el("a", {
            href: href(item.url),
            class: "mega-nav__link" + (active ? " is-active" : ""),
            "aria-haspopup": hasPanel ? "true" : null,
            "aria-expanded": hasPanel ? "false" : null,
            "aria-controls": hasPanel ? id : null,
            text: item.title,
          }),
          hasPanel && buildPanel(item, id, maxDepth, footerText),
        ),
      );
    });
  }

  function containsUrl(node, path) {
    if (!path) return false;
    if (node.url && href(node.url).replace(/\/$/, "") === path) return true;
    const kids = [].concat(
      node.primary || [],
      node.columns || [],
      node.links || [],
      node.children || [],
    );
    return kids.some(function (kid) {
      return containsUrl(kid, path);
    });
  }

  function toTree(item) {
    return {
      title: item.title,
      url: item.url,
      promos: promosOf(item),
      children: [].concat(
        item.primary || [],
        (item.columns || []).map(function (col) {
          return {
            title: col.title,
            url: col.url || item.url,
            children: col.links || [],
          };
        }),
      ),
    };
  }

  function buildDrill(links, level, id, parent, maxDepth, out) {
    const ul = el("ul", { class: "mm-col__list", role: "list" });
    const col = el(
      "div",
      {
        class: "mm-col",
        id: id,
        "data-level": level,
        style: "--level:" + level,
      },
      parent &&
        el(
          "div",
          { class: "mm-col__head" },
          el(
            "button",
            { type: "button", class: "mm-col__back", "data-mm-back": true },
            el("span", { class: "mm-col__back-icon", "aria-hidden": "true" }),
            parent.title,
          ),
          el("a", {
            href: href(parent.url),
            class: "mm-col__all",
            text: "Shop all " + parent.title,
          }),
        ),
      parent &&
        parent.promos &&
        parent.promos.length &&
        el(
          "div",
          { class: "mm-promos" },
          parent.promos.map(function (promo) {
            return el(
              "a",
              { href: href(promo.url || parent.url), class: "mm-promo" },
              promo.image &&
                el("img", {
                  src: promo.image,
                  alt: "",
                  loading: "lazy",
                  width: 300,
                  height: 375,
                }),
              promo.tag &&
                el("span", { class: "mega-promo__tag", text: promo.tag }),
              el("span", { class: "mm-promo__title", text: promo.title }),
            );
          }),
        ),
      ul,
    );
    out.push(col);

    links.forEach(function (link, i) {
      const childId = id + "-" + (i + 1);
      const isParent = hasChildren(link, level, maxDepth);
      ul.append(
        el(
          "li",
          {},
          el(
            "a",
            {
              href: href(link.url),
              class: "mm-item" + (isParent ? " mm-item--parent" : ""),
              "data-mm-target": isParent ? childId : null,
              "aria-controls": isParent ? childId : null,
              "aria-expanded": isParent ? "false" : null,
            },
            linkLabel(link),
            isParent &&
              el("span", { class: "mm-item__chevron", "aria-hidden": "true" }),
          ),
        ),
      );
      if (isParent)
        buildDrill(link.children, level + 1, childId, link, maxDepth, out);
    });
    return out;
  }

  function buildMobile(container, data, maxDepth) {
    const columns = buildDrill(data.map(toTree), 1, "md", null, maxDepth, []);
    columns.forEach(function (col) {
      container.append(col);
    });
  }

  function parseLinks(text) {
    const rootList = [];
    const stack = [{ depth: -1, list: rootList }];
    String(text || "")
      .split(/\r?\n/)
      .forEach(function (line) {
        const match = line.match(/^\s*(-*)\s*(.*)$/);
        const body = match[2].trim();
        if (!body) return;
        const depth = match[1].length;
        const parts = body.split("|").map(function (part) {
          return part.trim();
        });
        const link = { title: parts[0], url: parts[1] || "#" };
        if (parts[2]) link.badge = parts[2];
        if (parts[3]) link.swatch = parts[3];

        while (stack[stack.length - 1].depth >= depth) stack.pop();
        const parent = stack[stack.length - 1];
        const list = parent.link
          ? (parent.link.children = parent.link.children || [])
          : parent.list;
        list.push(link);
        stack.push({ depth: depth, link: link });
      });
    return rootList;
  }

  function normalizeItem(item) {
    return {
      id: item.id || null,
      title: item.title || "",
      url: item.url || "#",
      primary: item.primary || parseLinks(item.primaryText),
      columns: (item.columns || []).map(function (col) {
        return {
          title: col.title || "",
          url: col.url || null,
          links: col.links || parseLinks(col.linksText),
        };
      }),
      promos: promosOf(item).filter(function (promo) {
        return promo && (promo.title || promo.image);
      }),
    };
  }

  function readData() {
    const script = document.getElementById("MegaMenuData");
    if (!script) return null;
    try {
      return JSON.parse(script.textContent).map(normalizeItem);
    } catch (err) {
      console.error("[MegaMenu] Invalid menu data:", err.message);
      return null;
    }
  }

  function initAccordions(panel) {
    const columns = Array.from(panel.querySelectorAll(".mega-menu__col"));

    function updateFade(col) {
      const more = col.scrollTop + col.clientHeight < col.scrollHeight - 4;
      col.classList.toggle("has-more", more);
    }

    function updateAllFades() {
      columns.forEach(updateFade);
    }

    columns.forEach(function (col) {
      col.addEventListener("scroll", function () {
        updateFade(col);
      }, { passive: true });
    });

    function afterAnimation(li) {
      const col = li.closest(".mega-menu__col");
      if (!col) return;
      setTimeout(function () {
        updateFade(col);
        if (!li.classList.contains("is-open")) return;
        const box = col.getBoundingClientRect();
        const row = li.getBoundingClientRect();
        if (row.bottom > box.bottom) {
          col.scrollBy({
            top: Math.min(row.bottom - box.bottom + 12, row.top - box.top),
            behavior: "smooth",
          });
        }
      }, ACCORDION_ANIMATION);
    }

    function setOpen(li, open) {
      clearTimeout(li._closeTimer);
      li.classList.toggle("is-open", open);
      const link = li.querySelector(":scope > .mega-list__link");
      if (link) link.setAttribute("aria-expanded", String(open));
      if (!open)
        li.querySelectorAll(".mega-list__item.is-open").forEach(function (c) {
          setOpen(c, false);
        });
      afterAnimation(li);
    }

    function openOnly(li) {
      clearTimeout(li._closeTimer);
      if (li.classList.contains("is-open")) return;
      Array.from(li.parentElement.children).forEach(function (sib) {
        if (sib !== li && sib.classList.contains("is-open"))
          setOpen(sib, false);
      });
      setOpen(li, true);
    }

    panel.querySelectorAll(".mega-list__item--parent").forEach(function (li) {
      const link = li.querySelector(":scope > .mega-list__link");
      let openTimer = null;

      link.addEventListener("mouseenter", function () {
        if (!canHover.matches) return;
        clearTimeout(openTimer);
        openTimer = setTimeout(function () {
          openOnly(li);
        }, ACCORDION_DELAY);
      });
      link.addEventListener("mouseleave", function () {
        clearTimeout(openTimer);
      });

      li.addEventListener("mouseenter", function () {
        clearTimeout(li._closeTimer);
      });
      li.addEventListener("mouseleave", function () {
        if (!canHover.matches) return;
        clearTimeout(openTimer);
        if (!li.classList.contains("is-open")) return;
        li._closeTimer = setTimeout(function () {
          setOpen(li, false);
        }, ACCORDION_CLOSE_DELAY);
      });

      link.addEventListener("click", function (event) {
        if (canHover.matches || li.classList.contains("is-open")) return;
        event.preventDefault();
        openOnly(li);
      });
    });

    panel.addEventListener("keydown", function (event) {
      const link = event.target.closest("a");
      if (!link) return;
      const li = link.closest(".mega-list__item");

      if (
        event.key === "ArrowRight" &&
        li &&
        link.classList.contains("mega-list__link") &&
        li.classList.contains("mega-list__item--parent")
      ) {
        event.preventDefault();
        openOnly(li);
        const first = li.querySelector(":scope > .mega-acc a");
        if (first) first.focus();
      } else if (event.key === "ArrowLeft") {
        const acc = link.closest(".mega-acc");
        if (!acc) return;
        event.preventDefault();
        setOpen(acc.parentElement, false);
        acc.parentElement.querySelector(":scope > .mega-list__link").focus();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const col = link.closest(".mega-menu__col");
        if (!col) return;
        const links = Array.from(col.querySelectorAll("a")).filter(function (a) {
          return !a.closest(".mega-list__item:not(.is-open) > .mega-acc");
        });
        const i = links.indexOf(link);
        event.preventDefault();
        (event.key === "ArrowDown"
          ? links[i + 1] || links[0]
          : links[i - 1] || links[links.length - 1]
        ).focus();
      }
    });

    return {
      refresh: function () {
        requestAnimationFrame(updateAllFades);
      },
      reset: function () {
        panel
          .querySelectorAll(".mega-list__item.is-open")
          .forEach(function (li) {
            setOpen(li, false);
          });
        columns.forEach(function (col) {
          col.scrollTop = 0;
        });
      },
    };
  }

  function initMegaMenu(header) {
    const items = Array.from(header.querySelectorAll("[data-mega-item]"));
    const overlay = header.querySelector("[data-mega-overlay]");
    let current = null;
    let openTimer = null;
    let closeTimer = null;

    items.forEach(function (item) {
      const panel = item.querySelector(".mega-menu");
      item._accordions = panel ? initAccordions(panel) : null;
    });

    function setOpen(item, open) {
      item.classList.toggle("is-open", open);
      item
        .querySelector(".mega-nav__link")
        .setAttribute("aria-expanded", String(open));
      if (!item._accordions) return;
      if (open) item._accordions.refresh();
      else item._accordions.reset();
    }

    function open(item) {
      clearTimeout(closeTimer);
      if (current === item) return;
      if (current) setOpen(current, false);
      current = item;
      setOpen(item, true);
      header.classList.add("mega-is-open");
    }

    function close() {
      clearTimeout(openTimer);
      if (current) setOpen(current, false);
      current = null;
      header.classList.remove("mega-is-open");
    }

    items.forEach(function (item) {
      const link = item.querySelector(".mega-nav__link");

      item.addEventListener("mouseenter", function () {
        if (!canHover.matches) return;
        clearTimeout(closeTimer);
        clearTimeout(openTimer);
        if (current === item) return;
        openTimer = setTimeout(
          function () {
            open(item);
          },
          current ? SWITCH_DELAY : OPEN_DELAY,
        );
      });

      item.addEventListener("mouseleave", function () {
        if (!canHover.matches) return;
        clearTimeout(openTimer);
        closeTimer = setTimeout(close, CLOSE_DELAY);
      });

      link.addEventListener("click", function (event) {
        if (canHover.matches || current === item) return;
        event.preventDefault();
        open(item);
      });

      link.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowDown") return;
        event.preventDefault();
        open(item);
        const first = item.querySelector(".mega-menu a");
        if (first) first.focus();
      });

      item.addEventListener("focusin", function () {
        open(item);
      });
      item.addEventListener("focusout", function () {
        setTimeout(function () {
          if (current === item && !item.contains(document.activeElement))
            close();
        }, 0);
      });
    });

    if (overlay) overlay.addEventListener("click", close);

    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || !current) return;
      const link = current.querySelector(".mega-nav__link");
      close();
      link.focus();
    });

    document.addEventListener("click", function (event) {
      if (current && !header.contains(event.target)) close();
    });

    document.addEventListener("shopify:block:select", function (event) {
      const id = event.detail && event.detail.blockId;
      const item = items.find(function (it) {
        return it.dataset.blockId === id;
      });
      if (item) open(item);
    });
    document.addEventListener("shopify:block:deselect", close);
  }

  function initDrill(container) {
    const columns = Array.from(container.querySelectorAll(".mm-col"));

    function closeBelow(level) {
      columns.forEach(function (col) {
        const l = Number(col.dataset.level);
        if (l > level) col.classList.remove("is-visible");
        if (l >= level) {
          col.querySelectorAll(".mm-item.is-active").forEach(function (item) {
            item.classList.remove("is-active");
            item.setAttribute("aria-expanded", "false");
          });
        }
      });
    }

    container.addEventListener("click", function (event) {
      const back = event.target.closest("[data-mm-back]");
      if (back) {
        const col = back.closest(".mm-col");
        closeBelow(Number(col.dataset.level) - 1);
        const parent = container.querySelector(
          '[data-mm-target="' + col.id + '"]',
        );
        if (parent) parent.focus();
        return;
      }

      const item = event.target.closest(".mm-item--parent");
      if (!item) return;
      event.preventDefault();
      closeBelow(Number(item.closest(".mm-col").dataset.level));
      const target = document.getElementById(item.dataset.mmTarget);
      item.classList.add("is-active");
      item.setAttribute("aria-expanded", "true");
      target.classList.add("is-visible");
      setTimeout(function () {
        target.querySelector(".mm-col__back").focus();
      }, 50);
    });

    return {
      reset: function () {
        closeBelow(1);
      },
    };
  }

  function initDrawer(drawer, toggle, drill) {
    function openDrawer() {
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
      toggle.setAttribute("aria-expanded", "true");
      document.body.classList.add("drawer-open");
      drawer.querySelector("button[data-drawer-close]").focus();
    }

    function closeDrawer() {
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
      toggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("drawer-open");
      setTimeout(drill.reset, 350);
      toggle.focus();
    }

    toggle.addEventListener("click", openDrawer);
    drawer.querySelectorAll("[data-drawer-close]").forEach(function (node) {
      node.addEventListener("click", closeDrawer);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && drawer.classList.contains("is-open"))
        closeDrawer();
    });
    window
      .matchMedia("(min-width: 990px)")
      .addEventListener("change", function (e) {
        if (e.matches && drawer.classList.contains("is-open")) closeDrawer();
      });
  }

  function init() {
    const header = document.querySelector("[data-mega-header]");
    if (!header || header.dataset.megaReady) return;
    header.dataset.megaReady = "true";

    const data = readData();
    if (!data) return;
    const maxDepth = Number(header.dataset.maxDepth) || 8;

    const navList = header.querySelector("[data-mega-nav]");
    const drawerCols = document.querySelector("[data-mm-drawer]");
    const footerText = header.dataset.footerText || "";
    if (navList) buildDesktop(navList, data, maxDepth, footerText);
    if (drawerCols) buildMobile(drawerCols, data, maxDepth);

    initMegaMenu(header);
    const drawer = document.querySelector("[data-drawer]");
    const toggle = document.querySelector("[data-drawer-open]");
    if (drawer && toggle && drawerCols)
      initDrawer(drawer, toggle, initDrill(drawerCols));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  document.addEventListener("shopify:section:load", init);
})();
