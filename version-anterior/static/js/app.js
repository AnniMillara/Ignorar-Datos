// ContractFlow · interacciones mínimas. Todo funciona también sin JS (formularios GET y enlaces).
(function () {
  "use strict";

  // Menú lateral en pantallas pequeñas
  var sidebar = document.getElementById("sidebar");
  var backdrop = document.getElementById("sidebar-backdrop");
  var toggle = document.getElementById("btn-toggle-sidebar");
  function setSidebar(open) {
    if (!sidebar) return;
    sidebar.classList.toggle("is-open", open);
    if (backdrop) backdrop.classList.toggle("is-open", open);
    if (toggle) toggle.setAttribute("aria-expanded", String(open));
  }
  if (toggle) toggle.addEventListener("click", function () { setSidebar(!sidebar.classList.contains("is-open")); });
  if (backdrop) backdrop.addEventListener("click", function () { setSidebar(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setSidebar(false); });

  // Cerrar mensajes flash
  document.querySelectorAll(".js-dismiss").forEach(function (btn) {
    btn.addEventListener("click", function () { btn.closest(".flash").remove(); });
  });

  // Selector "Filas por página": navega conservando filtros y vuelve a la página 1
  document.querySelectorAll(".js-per-page").forEach(function (select) {
    select.addEventListener("change", function () {
      var url = new URL(window.location.href);
      url.searchParams.set("per_page", select.value);
      url.searchParams.delete("page");
      window.location.assign(url.toString());
    });
  });

  // Los formularios de filtro no envían campos vacíos (URLs limpias y estables para el RPA)
  document.querySelectorAll("form[role='search']").forEach(function (form) {
    form.addEventListener("submit", function () {
      form.querySelectorAll("input, select").forEach(function (el) {
        if (el.name && el.value === "") el.disabled = true;
      });
    });
  });
  // Al volver con "Atrás" (bfcache) se rehabilitan los campos
  window.addEventListener("pageshow", function () {
    document.querySelectorAll("form[role='search'] [disabled]").forEach(function (el) { el.disabled = false; });
  });
})();
