(function () {
  "use strict";

  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");

  const ACCORDION_ANIMATION = 380;

  const config = {
    openDelay: 150,
    switchDelay: 350,
    closeDelay: 450,
    subOpenDelay: 200,
    subCloseDelay: 350,
    maxDepth: 8,
    footerText: "",
    showFooter: true,
    showPromos: true,
    viewAllLabel: "View all",
    allLabel: "All",
    shopAllLabel: "Shop all",
  };

  function readConfig(header) {
    const d = header.dataset;
    const num = function (value, fallback) {
      const n = parseInt(value, 10);
      return isNaN(n) ? fallback : n;
    };
    config.openDelay = num(d.openDelay, 150);
    config.switchDelay = num(d.switchDelay, 350);
    config.closeDelay = num(d.closeDelay, 450);
    config.subOpenDelay = num(d.subOpenDelay, 200);
    config.subCloseDelay = num(d.subCloseDelay, 350);
    config.maxDepth = num(d.maxDepth, 8);
    config.footerText = d.footerText || "";
    config.showFooter = d.showFooter !== "false";
    config.showPromos = d.showPromos !== "false";
    config.viewAllLabel = d.viewAllLabel || "View all";
    config.allLabel = d.allLabel || "All";
    config.shopAllLabel = d.shopAllLabel || "Shop all";
  }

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
    if (!config.showPromos) return [];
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
            "data-node-id": link.id,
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
                  text: config.allLabel + " " + link.title,
                }),
                buildList(link.children, level + 1, maxDepth),
              ),
            ),
        );
      }),
    );
  }

  function buildPanel(item, id, maxDepth) {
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
                "data-node-id": item.primaryId,
              },
              primary.map(function (link) {
                return el(
                  "li",
                  { "data-node-id": link.id },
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
              {
                class: "mega-menu__col",
                style: "--i:" + i++,
                "data-node-id": col.id,
              },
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

      config.showFooter &&
        el(
          "div",
          { class: "mega-menu__footer" },
          el(
            "div",
            { class: "container mega-menu__footer-inner" },
            el(
              "a",
              { href: href(item.url), class: "mega-menu__all" },
              config.viewAllLabel + " " + item.title,
              el("span", {
                class: "mm-arrow",
                "aria-hidden": "true",
                text: "→",
              }),
            ),
            config.footerText &&
              el("span", { class: "mega-menu__perks", text: config.footerText }),
          ),
        ),
    );
  }

  function buildDesktop(list, data, maxDepth) {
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
            "data-menu-id": item.id,
          },
          el("a", {
            href: href(item.url),
            class: "mega-nav__link" + (active ? " is-active" : ""),
            "aria-haspopup": hasPanel ? "true" : null,
            "aria-expanded": hasPanel ? "false" : null,
            "aria-controls": hasPanel ? id : null,
            text: item.title,
          }),
          hasPanel && buildPanel(item, id, maxDepth),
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
            text: config.shopAllLabel + " " + parent.title,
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

  const NODE = "[data-mm-menu], [data-mm-col], [data-mm-link]";

  function kids(parent, selector) {
    return Array.from(parent.querySelectorAll(selector)).filter(function (node) {
      return node.parentElement.closest(NODE) === parent;
    });
  }

  function readLinks(parent) {
    return kids(parent, "[data-mm-link]")
      .map(function (node) {
        const d = node.dataset;
        const link = { id: d.id, title: d.title || "", url: d.url || "#" };
        if (d.badge) link.badge = d.badge;
        if (d.swatch) link.swatch = d.swatch;
        const children = readLinks(node);
        if (children.length) link.children = children;
        return link;
      })
      .filter(function (link) {
        return link.title;
      });
  }

  function readMenu(section) {
    const d = section.dataset;
    const item = {
      id: d.id,
      title: d.title || "",
      url: d.url || "#",
      primary: [],
      primaryId: null,
      columns: [],
      promos: [],
    };
    kids(section, "[data-mm-col]").forEach(function (col) {
      const links = readLinks(col);
      if (col.dataset.style === "primary") {
        item.primary = item.primary.concat(links);
        item.primaryId = item.primaryId || col.dataset.id;
      } else {
        item.columns.push({
          id: col.dataset.id,
          title: col.dataset.title || "",
          url: col.dataset.url || null,
          links: links,
        });
      }
    });
    section.querySelectorAll("[data-mm-promo]").forEach(function (node) {
      const p = node.dataset;
      if (!p.title && !p.image) return;
      item.promos.push({
        id: p.id,
        tag: p.tag,
        title: p.title,
        text: p.text,
        cta: p.cta,
        url: p.url,
        image: p.image,
      });
    });
    return item;
  }

  function readData() {
    const sections = Array.from(document.querySelectorAll("[data-mm-menu]"));
    if (sections.length) {
      return sections.map(readMenu).filter(function (item) {
        return item.title;
      });
    }
    const script = document.getElementById("MegaMenuData");
    if (!script) return null;
    try {
      return JSON.parse(script.textContent);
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
        }, config.subOpenDelay);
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
        }, config.subCloseDelay);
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
        panel.querySelectorAll(".is-editor-target").forEach(function (node) {
          node.classList.remove("is-editor-target");
        });
      },
      reveal: function (id) {
        const node = panel.querySelector('[data-node-id="' + id + '"]');
        panel.querySelectorAll(".is-editor-target").forEach(function (n) {
          n.classList.remove("is-editor-target");
        });
        if (!node) return;
        const chain = [];
        let li = node.closest(".mega-list__item");
        while (li) {
          if (li.classList.contains("mega-list__item--parent")) chain.unshift(li);
          li = li.parentElement.closest(".mega-list__item");
        }
        chain.forEach(openOnly);
        node.classList.add("is-editor-target");
        setTimeout(function () {
          const col = node.closest(".mega-menu__col");
          if (!col || col === node) return;
          const box = col.getBoundingClientRect();
          const row = node.getBoundingClientRect();
          col.scrollTop += row.top - box.top - box.height / 3;
          updateFade(col);
        }, ACCORDION_ANIMATION);
      },
    };
  }

  function initMegaMenu(header, signal) {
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
          current ? config.switchDelay : config.openDelay,
        );
      });

      item.addEventListener("mouseleave", function () {
        if (!canHover.matches) return;
        clearTimeout(openTimer);
        closeTimer = setTimeout(close, config.closeDelay);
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

    if (overlay) overlay.addEventListener("click", close, { signal });

    document.addEventListener(
      "keydown",
      function (event) {
        if (event.key !== "Escape" || !current) return;
        const link = current.querySelector(".mega-nav__link");
        close();
        link.focus();
      },
      { signal },
    );

    document.addEventListener(
      "click",
      function (event) {
        if (current && !header.contains(event.target)) close();
      },
      { signal },
    );

    function find(menuId) {
      return items.find(function (it) {
        return it.dataset.menuId === menuId;
      });
    }

    return {
      currentId: function () {
        return current ? current.dataset.menuId : null;
      },
      openMenu: function (menuId, nodeId) {
        const item = find(menuId);
        if (!item) return;
        clearTimeout(closeTimer);
        open(item);
        if (nodeId && item._accordions) item._accordions.reveal(nodeId);
      },
      close: close,
    };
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

  function initDrawer(drawer, toggle, drill, signal) {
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

    toggle.addEventListener("click", openDrawer, { signal });
    drawer.querySelectorAll("[data-drawer-close]").forEach(function (node) {
      node.addEventListener("click", closeDrawer, { signal });
    });
    document.addEventListener(
      "keydown",
      function (event) {
        if (event.key === "Escape" && drawer.classList.contains("is-open"))
          closeDrawer();
      },
      { signal },
    );
    window.matchMedia("(min-width: 990px)").addEventListener(
      "change",
      function (e) {
        if (e.matches && drawer.classList.contains("is-open")) closeDrawer();
      },
      { signal },
    );
  }

  let controller = null;
  let menu = null;

  function init() {
    const header = document.querySelector("[data-mega-header]");
    const openId = menu ? menu.currentId() : null;
    if (controller) controller.abort();
    controller = null;
    menu = null;
    if (!header) return;

    readConfig(header);
    const data = readData();
    const navList = header.querySelector("[data-mega-nav]");
    const drawerCols = document.querySelector("[data-mm-drawer]");
    if (navList) navList.textContent = "";
    if (drawerCols) drawerCols.textContent = "";
    if (!data || !data.length) return;

    controller = new AbortController();
    const signal = controller.signal;

    if (navList) buildDesktop(navList, data, config.maxDepth);
    if (drawerCols) buildMobile(drawerCols, data, config.maxDepth);

    menu = initMegaMenu(header, signal);
    const drawer = document.querySelector("[data-drawer]");
    const toggle = document.querySelector("[data-drawer-open]");
    if (drawer && toggle && drawerCols)
      initDrawer(drawer, toggle, initDrill(drawerCols), signal);

    if (openId && window.Shopify && Shopify.designMode) menu.openMenu(openId);
  }

  function menuSectionOf(target) {
    if (!target || !target.querySelector) return null;
    if (target.matches("[data-mm-menu]")) return target;
    return target.querySelector("[data-mm-menu]") || target.closest("[data-mm-menu]");
  }

  function later(fn) {
    setTimeout(fn, 0);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  document.addEventListener("shopify:section:load", init);
  document.addEventListener("shopify:section:reorder", init);
  document.addEventListener("shopify:section:unload", function () {
    later(init);
  });

  document.addEventListener("shopify:section:select", function (event) {
    const section = menuSectionOf(event.target);
    if (!section) return;
    later(function () {
      if (menu) menu.openMenu(section.dataset.id);
    });
  });

  document.addEventListener("shopify:section:deselect", function (event) {
    if (menuSectionOf(event.target) && menu) menu.close();
  });

  document.addEventListener("shopify:block:select", function (event) {
    const section = menuSectionOf(event.target);
    if (!section) return;
    const blockId = event.detail && event.detail.blockId;
    later(function () {
      if (menu) menu.openMenu(section.dataset.id, blockId);
    });
  });
})();
