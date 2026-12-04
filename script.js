/* ==========================================================================
   Interactividad del Portafolio — Jeimy Julieth Cabrera
   Implementación accesible con APIs nativas (<dialog>, popover, ResizeObserver).
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  /* ------------------------------------------------------------------------
     1. CONTROL DE ESQUEMA DE COLOR (Claro / Oscuro con persistencia)
     ------------------------------------------------------------------------ */
  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  const themeToggleBtn = document.getElementById("theme-toggle");

  const getSystemScheme = () =>
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

  const getActiveScheme = () => {
    const content = colorSchemeMeta?.getAttribute("content");
    if (content === "light" || content === "dark") return content;
    return getSystemScheme();
  };

  const applyStoredScheme = (value) => {
    if (!colorSchemeMeta) return;
    colorSchemeMeta.setAttribute("content", value ?? "light dark");
  };

  if (themeToggleBtn && colorSchemeMeta) {
    themeToggleBtn.addEventListener("click", () => {
      const targetScheme = getActiveScheme() === "dark" ? "light" : "dark";
      const systemScheme = getSystemScheme();

      try {
        if (targetScheme === systemScheme) {
          localStorage.removeItem("color-scheme");
          applyStoredScheme("light dark");
        } else {
          localStorage.setItem("color-scheme", targetScheme);
          applyStoredScheme(targetScheme);
        }
      } catch (_) {
        applyStoredScheme(targetScheme);
      }
    });

    window.addEventListener("storage", (event) => {
      if (event.key === "color-scheme") {
        applyStoredScheme(
          event.newValue === "light" || event.newValue === "dark"
            ? event.newValue
            : "light dark"
        );
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. BARRA DE NAVEGACIÓN RESPONSIVA (Patrón popover + is-wide)
     ------------------------------------------------------------------------ */
  const siteHeader = document.getElementById("site-header");
  const headerInner = document.getElementById("header-inner");
  const siteMenu = document.getElementById("site-menu");
  const menuButton = document.getElementById("menu-button");

  const supportsPopover = Object.hasOwn(HTMLElement.prototype, "popover");

  // Fallback ligero si un navegador antiguo no soporta el atributo popover
  if (!supportsPopover && siteMenu && menuButton) {
    siteMenu.removeAttribute("popover");
    menuButton.addEventListener("click", () => {
      const isOpen = siteMenu.classList.toggle(":popover-open");
      menuButton.setAttribute("aria-expanded", String(isOpen));
    });
  }

  let lastMeasuredWidth = 0;

  const syncHeaderLayout = () => {
    if (!siteHeader || !headerInner || !siteMenu) return;

    const wasWide = siteHeader.classList.contains("is-wide");
    const wasOpen =
      supportsPopover && siteMenu.hasAttribute("popover") && siteMenu.matches(":popover-open");

    // Evitar recalcular mientras está colapsado salvo si la cabecera creció
    if (!wasWide && headerInner.clientWidth <= lastMeasuredWidth) return;
    lastMeasuredWidth = headerInner.clientWidth;

    siteHeader.classList.add("is-measuring", "is-wide");
    if (supportsPopover) siteMenu.removeAttribute("popover");

    const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth;

    if (fitsInline) {
      siteHeader.classList.add("is-wide");
      if (supportsPopover) siteMenu.removeAttribute("popover");
      siteMenu.classList.remove(":popover-open");
    } else {
      siteHeader.classList.remove("is-wide");
      if (supportsPopover) {
        siteMenu.setAttribute("popover", "auto");
        if (wasOpen) {
          try {
            siteMenu.showPopover();
          } catch (_) {
            /* Ignorar si no es posible reabrir */
          }
        }
      }
    }

    requestAnimationFrame(() => {
      siteHeader.classList.remove("is-measuring");
    });
  };

  if ("ResizeObserver" in window && siteHeader && siteMenu) {
    const headerObserver = new ResizeObserver(syncHeaderLayout);
    headerObserver.observe(siteHeader);
    headerObserver.observe(siteMenu);
  }
  syncHeaderLayout();

  // Cerrar el menú popover móvil al hacer clic en un enlace de sección
  if (siteMenu) {
    siteMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        if (supportsPopover && siteMenu.matches(":popover-open")) {
          siteMenu.hidePopover();
        } else {
          siteMenu.classList.remove(":popover-open");
        }
      });
    });
  }

  // Indicar sección visible en la navegación con aria-current="location"
  const navLinks = Array.from(document.querySelectorAll('#site-menu a[href^="#"]'));
  const observedSections = navLinks
    .map((link) => {
      const id = link.getAttribute("href")?.slice(1);
      return id ? document.getElementById(id) : null;
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && observedSections.length > 0) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries.find((entry) => entry.isIntersecting);
        if (!visibleEntry) return;
        const activeId = `#${visibleEntry.target.id}`;
        navLinks.forEach((link) => {
          if (link.getAttribute("href") === activeId) {
            link.setAttribute("aria-current", "location");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
    );

    observedSections.forEach((section) => sectionObserver.observe(section));
  }

  /* ------------------------------------------------------------------------
     3. FILTRO DE CURSOS (Finanzas / Proyectos)
     ------------------------------------------------------------------------ */
  const filterButtons = document.querySelectorAll(".filter-btn");
  const courseCards = document.querySelectorAll("#courses-grid .academic-card");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const selected = button.dataset.filter;

      filterButtons.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn === button));
      });

      courseCards.forEach((card) => {
        const matches = selected === "todos" || card.dataset.category === selected;
        card.hidden = !matches;
      });
    });
  });

  /* ------------------------------------------------------------------------
     4. MODAL NATIVO <dialog> DE CURSOS Y PROYECTOS
     (SECCIÓN EDITABLE: Puedes actualizar aquí las descripciones detalladas)
     ------------------------------------------------------------------------ */
  const DETAIL_ITEMS = {
    "curso-finanzas-1": {
      category: "Curso de Finanzas",
      title: "Análisis Financiero y Toma de Decisiones",
      description:
        "Formación enfocada en el diagnóstico económico y financiero de organizaciones a partir de su información contable y operativa, orientada a sustentar decisiones administrativas.",
      points: [
        "Lectura estructurada de Balance General, Estado de Resultados y Flujo de Efectivo.",
        "Cálculo e interpretación de indicadores de liquidez, actividad, endeudamiento y rentabilidad (ROA, ROE).",
        "Identificación de alertas tempranas y oportunidades de eficiencia en el capital de trabajo."
      ],
      tags: ["Estados financieros", "Razones financieras", "Capital de trabajo"]
    },
    "curso-finanzas-2": {
      category: "Curso de Finanzas",
      title: "Presupuestos, Costos y Valoración de Inversiones",
      description:
        "Aplicación práctica de herramientas de planeación financiera y evaluación de alternativas de inversión para respaldar la asignación eficiente de recursos.",
      points: [
        "Elaboración de presupuestos de operación, tesorería y escenarios de sensibilidad.",
        "Clasificación de costos fijos y variables y cálculo de punto de equilibrio.",
        "Evaluación financiera de proyectos mediante Valor Presente Neto (VPN), Tasa Interna de Retorno (TIR) y relación beneficio-costo."
      ],
      tags: ["Presupuestos", "Costeo", "VPN y TIR"]
    },
    "curso-proyectos-1": {
      category: "Curso de Proyectos",
      title: "Formulación y Evaluación de Proyectos",
      description:
        "Metodología integral para transformar necesidades o ideas de negocio en proyectos estructurados técnica, administrativa, legal y financieramente.",
      points: [
        "Diagnóstico de situación problemática mediante árbol de problemas y árbol de objetivos.",
        "Definición de propuesta de valor, estudio de mercado y dimensionamiento técnico.",
        "Construcción de matriz de marco lógico y evaluación ex ante de viabilidad."
      ],
      tags: ["Marco lógico", "Factibilidad", "Formulación"]
    },
    "curso-proyectos-2": {
      category: "Curso de Proyectos",
      title: "Planificación, Seguimiento y Control de Proyectos",
      description:
        "Herramientas prácticas para organizar la ejecución de proyectos garantizando el cumplimiento de alcance, tiempos, costos y estándares de calidad.",
      points: [
        "Descomposición del trabajo (EDT/WBS), definición de hitos y ruta crítica.",
        "Matriz de riesgos y estrategias de mitigación durante el ciclo de ejecución.",
        "Seguimiento de avance mediante indicadores de desempeño (KPIs) e informes de estado."
      ],
      tags: ["EDT / WBS", "Gestión de riesgos", "Indicadores KPI"]
    },
    "exp-diagnostico": {
      category: "Experiencia Académica",
      title: "Diagnóstico Organizacional y Plan de Mejora Empresarial",
      description:
        "Ejercicio académico desarrollado en el marco de la formación en Administración de Empresas en la Universidad Nacional de Colombia, analizando la dinámica interna y externa de una organización.",
      points: [
        "Levantamiento de información organizacional y mapeo de procesos clave.",
        "Aplicación de matrices diagnósticas (DOFA, análisis del entorno y cadena de valor).",
        "Propuesta de plan de mejoramiento priorizado con responsables, plazos e indicadores."
      ],
      tags: ["Diagnóstico", "Estrategia", "Mejora continua"]
    },
    "exp-financiero": {
      category: "Experiencia Académica",
      title: "Estructuración y Evaluación Financiera de Proyecto de Inversión",
      description:
        "Modelo financiero y análisis de factibilidad diseñado para evaluar la sostenibilidad económica de una propuesta empresarial.",
      points: [
        "Proyección de ingresos, estructura de costos, gastos administrativos e inversión inicial.",
        "Construcción de flujo de caja del proyecto y cálculo de indicadores de rentabilidad.",
        "Análisis de escenarios (optimista, base y conservador) para gestionar la incertidumbre."
      ],
      tags: ["Modelado financiero", "Flujo de caja", "Evaluación"]
    },
    "exp-academica": {
      category: "Guía de Personalización",
      title: "Cómo editar tus secciones académicas",
      description:
        "Este bloque está diseñado para que registres tus propias monitorías, semilleros de investigación, prácticas universitarias o certificaciones.",
      points: [
        "En index.html, busca los comentarios marcados como <!-- SECCIÓN EDITABLE --> para cambiar tus textos, correo y fechas.",
        "En script.js, actualiza el objeto DETAIL_ITEMS si deseas personalizar la información que aparece dentro de esta ventana.",
        "Puedes usar el botón «Imprimir o guardar PDF» del inicio para exportar una versión limpia tipo hoja de vida."
      ],
      tags: ["Personalizable", "HTML semántico", "Portafolio UNAL"]
    }
  };

  const detailDialog = document.getElementById("detail-dialog");
  const dialogCategory = document.getElementById("dialog-category");
  const dialogTitle = document.getElementById("dialog-title");
  const dialogDescription = document.getElementById("dialog-description");
  const dialogPoints = document.getElementById("dialog-points");
  const dialogTags = document.getElementById("dialog-tags");

  const openDetailDialog = (key) => {
    const item = DETAIL_ITEMS[key];
    if (!item || !detailDialog) return;

    dialogCategory.textContent = item.category;
    dialogTitle.textContent = item.title;
    dialogDescription.textContent = item.description;

    dialogPoints.replaceChildren(
      ...item.points.map((pointText) => {
        const li = document.createElement("li");
        li.textContent = pointText;
        return li;
      })
    );

    dialogTags.replaceChildren(
      ...item.tags.map((tagText) => {
        const li = document.createElement("li");
        li.className = "tag";
        li.textContent = tagText;
        return li;
      })
    );

    detailDialog.showModal();
  };

  document.querySelectorAll(".open-detail-btn").forEach((button) => {
    button.addEventListener("click", () => {
      openDetailDialog(button.dataset.detail);
    });
  });

  // Fallback de light-dismiss para navegadores sin soporte de closedby="any" (ej. Safari)
  if (detailDialog && !("closedBy" in HTMLDialogElement.prototype)) {
    const isOutsideDialog = (event, dialog) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    detailDialog.addEventListener("pointerdown", (event) => {
      pressedOutside = isOutsideDialog(event, detailDialog);
    });
    detailDialog.addEventListener("pointerup", (event) => {
      if (pressedOutside && isOutsideDialog(event, detailDialog)) {
        detailDialog.close();
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. BOTÓN DE IMPRESIÓN / EXPORTACIÓN PDF
     ------------------------------------------------------------------------ */
  const printCvBtn = document.getElementById("print-cv-btn");
  if (printCvBtn) {
    printCvBtn.addEventListener("click", () => window.print());
  }

  /* ------------------------------------------------------------------------
     6. COPIAR CORREO ELECTRÓNICO AL PORTAPAPELES
     ------------------------------------------------------------------------ */
  const copyEmailBtn = document.getElementById("copy-email-btn");
  const copyStatus = document.getElementById("copy-status");
  const contactEmailLink = document.getElementById("contact-email-link");

  if (copyEmailBtn && contactEmailLink) {
    copyEmailBtn.addEventListener("click", async () => {
      const email = contactEmailLink.textContent.trim();
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(email);
        } else {
          const tempInput = document.createElement("textarea");
          tempInput.value = email;
          tempInput.setAttribute("readonly", "");
          tempInput.style.position = "absolute";
          tempInput.style.left = "-9999px";
          document.body.appendChild(tempInput);
          tempInput.select();
          document.execCommand("copy");
          document.body.removeChild(tempInput);
        }
        if (copyStatus) {
          copyStatus.textContent = `Correo copiado al portapapeles: ${email}`;
          setTimeout(() => {
            copyStatus.textContent = "";
          }, 3000);
        }
      } catch (_) {
        if (copyStatus) {
          copyStatus.textContent = `Puedes copiar el correo manualmente: ${email}`;
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. VALIDACIÓN ACCESIBLE DEL FORMULARIO DE CONTACTO
     ------------------------------------------------------------------------ */
  const contactForm = document.getElementById("contact-form");
  const formFeedback = document.getElementById("form-feedback");

  if (contactForm && formFeedback) {
    const fields = [
      {
        input: document.getElementById("contact-name"),
        errorEl: document.getElementById("error-name"),
        emptyMsg: "Por favor, escribe tu nombre completo."
      },
      {
        input: document.getElementById("contact-email"),
        errorEl: document.getElementById("error-email"),
        emptyMsg: "Por favor, ingresa tu correo electrónico.",
        invalidMsg: "Ingresa una dirección de correo válida (ejemplo@dominio.com)."
      },
      {
        input: document.getElementById("contact-subject"),
        errorEl: document.getElementById("error-subject"),
        emptyMsg: "Indica el motivo o asunto del mensaje."
      },
      {
        input: document.getElementById("contact-message"),
        errorEl: document.getElementById("error-message"),
        emptyMsg: "Escribe un breve mensaje antes de enviar."
      }
    ];

    const validateField = ({ input, errorEl, emptyMsg, invalidMsg }) => {
      if (!input || !errorEl) return true;
      const value = input.value.trim();

      if (!value) {
        input.setAttribute("aria-invalid", "true");
        errorEl.textContent = emptyMsg;
        return false;
      }

      if (input.type === "email" && !input.checkValidity()) {
        input.setAttribute("aria-invalid", "true");
        errorEl.textContent = invalidMsg || emptyMsg;
        return false;
      }

      input.removeAttribute("aria-invalid");
      errorEl.textContent = "";
      return true;
    };

    fields.forEach((field) => {
      field.input?.addEventListener("input", () => {
        if (field.input.getAttribute("aria-invalid") === "true") {
          validateField(field);
        }
      });
    });

    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();

      let firstInvalid = null;
      fields.forEach((field) => {
        const valid = validateField(field);
        if (!valid && !firstInvalid) {
          firstInvalid = field.input;
        }
      });

      if (firstInvalid) {
        formFeedback.hidden = false;
        formFeedback.className = "form-feedback form-feedback--err";
        formFeedback.textContent =
          "Revisa los campos señalados antes de enviar tu mensaje.";
        firstInvalid.focus();
        return;
      }

      const senderName = document.getElementById("contact-name").value.trim();
      formFeedback.hidden = false;
      formFeedback.className = "form-feedback form-feedback--ok";
      formFeedback.textContent = `Gracias, ${senderName}. Tu mensaje fue registrado correctamente. Jeimy Julieth Cabrera responderá a la brevedad.`;
      contactForm.reset();
    });
  }
});
