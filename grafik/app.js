let days = [];
let allDays = [];
const monthSelect = document.getElementById("monthFilter");
const monthKey = date => date.split(".").slice(1).reverse().join("-");
const dateKey = date => date.split(".").reverse().join("-");
const kpFor = day => Array.isArray(day.kp) ? day.kp : [];
const escapeText = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const kpText = day => kpFor(day).map(escapeText).join(", ") || "—";
function monthLabel(key) {
    const [y,m] = key.split("-").map(Number);
    return new Intl.DateTimeFormat("uk-UA", {month:"long", year:"numeric", timeZone:"UTC"}).format(new Date(Date.UTC(y,m-1,1)));
}
function initMonths() {
    allDays = [...days].sort((a,b)=>dateKey(a.date).localeCompare(dateKey(b.date)));
    const keys = [...new Set(allDays.map(d=>monthKey(d.date)))];
    monthSelect.replaceChildren(...keys.map(key=>new Option(monthLabel(key),key)));
    const current = monthKey(getTodayDate());
    monthSelect.value = keys.includes(current) ? current : keys[keys.length-1] || "";
    days = allDays.filter(d=>monthKey(d.date)===monthSelect.value);
    monthSelect.onchange = () => {
        days = allDays.filter(d=>monthKey(d.date)===monthSelect.value);
        state.selectedDay=0;
        fillPeopleFilter();
        if (![...elements.personFilter.options].some(o=>o.value===state.selectedPerson)) state.selectedPerson="";
        restoreFilterValue();
        const idx=getVisibleDays().findIndex(d=>d.date===getTodayDate());
        if(idx>=0) state.selectedDay=idx;
        render();
    };
}
/* =========================================================
   STATE
========================================================= */

const state = {
    selectedDay: 0,
    mode: "calendar",
    selectedPerson: "",
    theme: localStorage.getItem("theme") || "light"
};

/* =========================================================
   DOM ELEMENTS
========================================================= */

const elements = {

    calendar:
        document.getElementById("calendar"),

    details:
        document.getElementById("details"),

    personFilter:
        document.getElementById("personFilter"),

    searchInput:
        document.getElementById("searchInput"),
     
    totalVisible:
        document.getElementById("totalVisible"),

    themeToggle:
        document.getElementById("themeToggle"),

    gridButton:
        document.getElementById("gridMode"),

    listButton:
        document.getElementById("listMode"),

    printButton:
        document.getElementById("printBtn"),

    pdfButton:
        document.getElementById("pdfBtn")
};

/* =========================================================
   CONSTANTS
========================================================= */

const mobileViewport = window.matchMedia("(max-width: 768px)");

function effectiveViewMode() {
    return mobileViewport.matches ? "calendar" : state.mode;
}

const WEEKDAYS = [
    "Пн",
    "Вт",
    "Ср",
    "Чт",
    "Пт",
    "Сб",
    "Нд"
];

/* =========================================================
   INIT
========================================================= */



function init() {

    detectCurrentDay();

    fillPeopleFilter();

    applyTheme();

    bindEvents();

    updateViewButtons();

    render();

    requestAnimationFrame(() => {

    showDetails();

});
}

/* =========================================================
   CURRENT DAY
========================================================= */

function detectCurrentDay() {

    const today =
        new Intl.DateTimeFormat(
            "uk-UA",
            {
                timeZone:
                    "Europe/Kyiv",

                day: "2-digit",

                month: "2-digit",

                year: "numeric"
            }
        ).format(
            new Date()
        );

    const index =
        days.findIndex(
            day =>
                day.date === today
        );

    if (index >= 0) {
        state.selectedDay = index;
    }
}

/* =========================================================
   EVENTS
========================================================= */

function bindEvents() {

    elements.gridButton?.addEventListener(
        "click",
        () => {

            if (mobileViewport.matches) return;

            state.mode =
                "calendar";

            updateViewButtons();

            renderCalendar();
        }
    );

    elements.listButton?.addEventListener(
        "click",
        () => {

            if (mobileViewport.matches) return;

            state.mode =
                "list";

            updateViewButtons();

            renderCalendar();
        }
    );

    elements.personFilter?.addEventListener(
        "change",
        () => {

            state.selectedPerson =
                elements.personFilter.value;

            state.selectedDay = 0;

            render();
        }
    );

    elements.searchInput?.addEventListener(
        "input",
        () => {

            state.selectedDay = 0;

            render();
        }
    );

    elements.themeToggle?.addEventListener(
        "click",
        toggleTheme
    );

    elements.printButton?.addEventListener(
        "click",
        () => window.print()
    );

    elements.pdfButton?.addEventListener(
        "click",
        exportPdf
    );

    bindBottomNavigation();
}

/* =========================================================
   THEME
========================================================= */

function applyTheme() { /* Shared theme.js controls both views. */ }

function toggleTheme() {

    state.theme =
        state.theme === "dark"
            ? "light"
            : "dark";

    localStorage.setItem(
        "theme",
        state.theme
    );

    applyTheme();
}

/* =========================================================
   FILTERS
========================================================= */

function getSearchValue() {

    return elements.searchInput
        ?.value
        ?.trim()
        ?.toLowerCase() || "";
}

function getVisibleDays() {

    const search =
        getSearchValue();

    return days.filter(day => {

        const personMatch =
            !state.selectedPerson ||
            [...day.team, ...kpFor(day)].includes(state.selectedPerson);

        const searchMatch =
            !search ||
            [...day.team, ...kpFor(day)].some(person =>
                person
                    .toLowerCase()
                    .includes(search)
            ) ||
            String(day.duty ?? "")
                .toLowerCase()
                .includes(search);

        return (
            personMatch &&
            searchMatch
        );
    });
}

/* =========================================================
   PEOPLE FILTER
========================================================= */

function fillPeopleFilter() {

    if (!elements.personFilter) {
        return;
    }

    elements.personFilter.replaceChildren(new Option("Вибрати", ""));
    const people = [
        ...new Set(
            days.flatMap(
                day => [...day.team, ...kpFor(day)]
            )
        )
    ].sort(
        (a, b) =>
            a.localeCompare(
                b,
                "uk"
            )
    );

    people.forEach(person => {

        const option =
            document.createElement(
                "option"
            );

        option.value =
            person;

        option.textContent =
            person;

        elements.personFilter.appendChild(
            option
        );
    });
}

/* =========================================================
   VIEW MODE
========================================================= */

function updateViewButtons() {
    elements.gridButton?.setAttribute("aria-pressed", String(effectiveViewMode() === "calendar"));
    elements.listButton?.setAttribute("aria-pressed", String(effectiveViewMode() === "list"));

    elements.gridButton?.classList.toggle(
        "active",
        effectiveViewMode() === "calendar"
    );

    elements.listButton?.classList.toggle(
        "active",
        effectiveViewMode() === "list"
    );
}

/* =========================================================
   PDF EXPORT
========================================================= */

function exportPdf() {

    if (
        typeof html2pdf ===
        "undefined"
    ) {

        alert(
            "Для PDF експорту потрібно підключити html2pdf.js"
        );

        return;
    }

    html2pdf()
        .set({
            margin: 10,
            filename:
                "grafik-cherguvan.pdf",
            image: {
                type: "jpeg",
                quality: 0.98
            },
            html2canvas: {
                scale: 2
            },
            jsPDF: {
                unit: "mm",
                format: "a4",
                orientation: "portrait"
            }
        })
        .from(document.body)
        .save();
}
/* =========================================================
   MAIN RENDER
========================================================= */

function render() {

    renderCalendar();

    const visibleDays =
        getVisibleDays();

    if (
        visibleDays.length &&
        state.selectedDay >=
            visibleDays.length
    ) {

        state.selectedDay = 0;
    }

    showDetails();
}

/* =========================================================
   CALENDAR RENDER
========================================================= */

function renderCalendar() {

    const visibleDays =
        getVisibleDays();

    updateCounter(
        visibleDays
    );

    if (
        state.selectedDay >=
        visibleDays.length
    ) {
        state.selectedDay = 0;
    }

    if (
        effectiveViewMode() === "list"
    ) {

        renderList(
            visibleDays
        );

        return;
    }

    renderGrid(
        visibleDays
    );
}

/* =========================================================
   GRID MODE
========================================================= */

function renderGrid(
    visibleDays
) {

    let html =
        `<div class="calendar-grid">`;

    WEEKDAYS.forEach(
        weekday => {

            html += `
                <div class="weekday">
                    ${weekday}
                </div>
            `;
        }
    );

    const today =
        getTodayDate();

    if (!visibleDays.length) { renderEmptyCalendar(); return; }
    const first = days[0]?.date;
    if (first) {
        const [d,m,y]=first.split(".").map(Number);
        const offset=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7;
        html += '<div class="day-placeholder month-gap" aria-hidden="true"></div>'.repeat(offset);
    }
    let prevDay = 0;
    visibleDays.forEach(
        (
            day,
            index
        ) => {
            const dateNumber = Number(day.date.split(".")[0]);
            html += '<div class="day-placeholder month-gap" aria-hidden="true"></div>'.repeat(Math.max(0,dateNumber-prevDay-1));
            prevDay = dateNumber;

            const selected =
                state.selectedDay === index;

            const isToday =
                day.date === today;

            html += `

                <button
                    class="
                        day
                        ${selected ? "selected" : ""}
                        ${isToday ? "today" : ""}
                    "
                    data-index="${index}"
                >

                    <span class="day-number">
                        ${parseDate(day.date)}
                    </span>

                    <div class="day-team">
                        ${day.team.map(escapeText).join(" • ")}
                    </div>

                    <span class="day-duty">
                        ${escapeText(day.duty) || "—"}
                    </span>
                    <span class="day-kp">КП: ${kpText(day)}</span>

                </button>

            `;
        }
    );

    html += `</div>`;

    elements.calendar.innerHTML =
        html;

    bindDayButtons();
}

/* =========================================================
   DAY BUTTONS
========================================================= */

function bindDayButtons() {

    const buttons =
        elements.calendar.querySelectorAll(
            ".day"
        );

    buttons.forEach(
        button => {

            button.addEventListener(
                "click",
                () => {

                    state.selectedDay =
                        Number(
                            button.dataset.index
                        );

                    render();
                }
            );
        }
    );
}

/* =========================================================
   LIST MODE
========================================================= */

function renderList(
    visibleDays
) {

    elements.calendar.innerHTML = `
        <div class="list-view">

            ${visibleDays
                .map(
                    (
                        day,
                        index
                    ) => {

                        const selected =
                            state.selectedDay ===
                            index;

                        return `
                            <button
                                class="
                                    list-item
                                    ${
                                        selected
                                            ? "selected"
                                            : ""
                                    }
                                "
                                data-index="${index}"
                            >

                                <div class="list-item__date">
                                    ${escapeText(day.date)}
                                </div>

                                <div class="list-item__crew">
                                    ${day.team.map(escapeText).join(", ")}
                                </div>

                                <div class="list-item__duty">
                                    ${escapeText(day.duty) || "—"}
                                </div>
                                <div class="list-item__kp">КП: ${kpText(day)}</div>

                            </button>
                        `;
                    }
                )
                .join("")}

        </div>
    `;

    bindListButtons();
}

/* =========================================================
   LIST BUTTONS
========================================================= */

function bindListButtons() {

    const buttons =
        elements.calendar.querySelectorAll(
            ".list-item"
        );

    buttons.forEach(
        button => {

            button.addEventListener(
                "click",
                () => {

                    state.selectedDay =
                        Number(
                            button.dataset.index
                        );

                    render();
                }
            );
        }
    );
}

/* =========================================================
   COUNTER
========================================================= */

function updateCounter(
    visibleDays
) {

    if (
        !elements.totalVisible
    ) {
        return;
    }

    const count =
        visibleDays.length;

    elements.totalVisible.textContent =
        `${count} ${
            getDaysWord(
                count
            )
        }`;
}

/* =========================================================
   DATE HELPERS
========================================================= */

function getTodayDate() {

    return new Intl.DateTimeFormat(
        "uk-UA",
        {
            timeZone:
                "Europe/Kyiv",

            day: "2-digit",

            month: "2-digit",

            year: "numeric"
        }
    ).format(
        new Date()
    );
}

function parseDate(
    date
) {

    const [
        day,
        month
    ] = date.split(".");

    return `${day}.${month}`;
}

function getDaysWord(
    count
) {

    if (
        count % 10 === 1 &&
        count % 100 !== 11
    ) {
        return "день";
    }

    if (
        count % 10 >= 2 &&
        count % 10 <= 4 &&
        !(
            count % 100 >= 12 &&
            count % 100 <= 14
        )
    ) {
        return "дні";
    }

    return "днів";
}
/* =========================================================
   DETAILS PANEL
========================================================= */

function showDetails() {

    const visibleDays =
        getVisibleDays();

    if (!visibleDays.length) {

        elements.details.innerHTML = `
            <div class="details-empty">

                <div class="details-empty__icon">
                    📌
                </div>

                <p>
                    Дані не знайдено
                </p>

            </div>
        `;

        return;
    }

    const day =
        visibleDays[
            state.selectedDay
        ];

    if (!day) return;

    elements.details.innerHTML = `

        <div class="details-header">

            <h3>
                ${escapeText(day.date)}
            </h3>

            <p>
                ${escapeText(day.weekday)}
            </p>

        </div>

        <div class="details-body">

            <div class="details-section">

                <span class="details-label">
                    СКЛАД ЗМІНИ
                </span>

                ${renderCrew(
                    day.team
                )}

            </div>

            <div class="details-section">

                <div class="duty-box">

                    <div
                        class="duty-box__title"
                    >
                        Черговий на добу
                    </div>

                    <div
                        class="duty-box__person"
                    >
                        ${escapeText(day.duty) || "—"}
                    </div>

                </div>

            </div>
            <div class="details-section">
                <span class="details-label">КП</span>
                ${kpFor(day).length ? renderCrew(kpFor(day)) : '<p class="kp-empty">Не призначено</p>'}
            </div>

        </div>
    `;
}

/* =========================================================
   CREW LIST
========================================================= */

function renderCrew(
    team
) {

    return team
        .map(
            member => {

                return `

                    <div class="member">

                        <div class="avatar">
                            ${
                                escapeText(member.charAt(0))
                            }
                        </div>

                        <div class="member-name">
                            ${escapeText(member)}
                        </div>

                    </div>

                `;
            }
        )
        .join("");
}

/* =========================================================
   TOP PERFORMER
========================================================= */

function getTopPerson() {

    const stats =
        buildStats();

    const sorted =
        Object.entries(
            stats
        ).sort(
            (
                a,
                b
            ) =>
                b[1].duties -
                a[1].duties
        );

    return sorted[0]
        ? sorted[0][0]
        : null;
}
/* =========================================================
   BOTTOM NAVIGATION
========================================================= */

function bindBottomNavigation() {

    const buttons =
        document.querySelectorAll(
            ".bottom-nav__item"
        );

    if (!buttons.length) {
        return;
    }

    buttons.forEach(button => {

        button.addEventListener(
            "click",
            () => {

                buttons.forEach(btn => {

                    btn.classList.remove(
                        "active"
                    );
                });

                button.classList.add(
                    "active"
                );

                scrollToSection(
                    button.dataset.section
                );
            }
        );
    });
}

function scrollToSection(
    section
) {

    const targets = {

        calendar:
            document.querySelector(
                ".calendar-card"
            ),

        details:
            document.getElementById(
                "details"
            ),

        stats:
            document.getElementById(
                "statisticsSection"
            ),

        search:
            document.querySelector(
                ".toolbar"
            )
    };

    const target =
        targets[section];

    if (!target) {
        return;
    }

    target.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

/* =========================================================
   LOCAL STORAGE
========================================================= */

function savePreferences() {

    localStorage.setItem(
        "schedule-mode",
        state.mode
    );

    localStorage.setItem(
        "schedule-person",
        state.selectedPerson || ""
    );
}

function restorePreferences() {

    const savedMode =
        localStorage.getItem(
            "schedule-mode"
        );

    const savedPerson =
        localStorage.getItem(
            "schedule-person"
        );

    if (
        savedMode ===
            "calendar" ||
        savedMode === "list"
    ) {

        state.mode =
            savedMode;
    }

    if (savedPerson) {

        state.selectedPerson =
            savedPerson;
    }
}

function restoreFilterValue() {

    if (
        !elements.personFilter
    ) {
        return;
    }

    elements.personFilter.value =
        state.selectedPerson;
}

/* =========================================================
   OVERRIDE EVENT LISTENERS
========================================================= */

function bindStorageEvents() {

    elements.personFilter?.addEventListener(
        "change",
        () => {

            savePreferences();
        }
    );

    elements.gridButton?.addEventListener(
        "click",
        savePreferences
    );

    elements.listButton?.addEventListener(
        "click",
        savePreferences
    );
}

/* =========================================================
   SEARCH UTILS
========================================================= */

function resetFilters() {

    state.selectedPerson = "";

    if (
        elements.personFilter
    ) {
        elements.personFilter.value =
            "";
    }

    if (
        elements.searchInput
    ) {
        elements.searchInput.value =
            "";
    }

    render();
}

function hasResults() {

    return (
        getVisibleDays()
            .length > 0
    );
}

/* =========================================================
   SAFE ARRAY ACCESS
========================================================= */

function getSelectedDay() {

    const visibleDays =
        getVisibleDays();

    if (
        !visibleDays.length
    ) {
        return null;
    }

    return (
        visibleDays[
            state.selectedDay
        ] || visibleDays[0]
    );
}

/* =========================================================
   SCROLL TO CURRENT DAY
========================================================= */

function scrollToCurrentDay() {
    if (window.matchMedia("(max-width: 768px)").matches) return;

    requestAnimationFrame(
        () => {

            const current =
                document.querySelector(
                    ".day.today"
                );

            if (!current) {
                return;
            }

            current.scrollIntoView({
                block: "nearest",
                inline: "center"
            });
        }
    );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function renderEmptyCalendar() {

    elements.calendar.innerHTML = `
        <div class="details-empty">

            <div class="details-empty__icon">
                🔍
            </div>

            <p>
                За вашим запитом
                нічого не знайдено
            </p>

        </div>
    `;
}

/* =========================================================
   APP VALIDATION
========================================================= */

function validateData() {

    if (
        typeof days ===
            "undefined" ||
        !Array.isArray(days)
    ) {

        console.error(
            "data.js не містить масив days"
        );

        return false;
    }

    return true;
}

/* =========================================================
   RELOAD RENDER
========================================================= */

function rerender() {

    if (!validateData()) {
        return;
    }

    render();
}

/* =========================================================
   APPLICATION BOOTSTRAP
========================================================= */

(function bootstrap() {

    const originalInit =
        init;

    init = function () {

        if (
            !validateData()
        ) {
            return;
        }

        restorePreferences();
        initMonths();
        detectCurrentDay();

        fillPeopleFilter();

        if (![...elements.personFilter.options].some(o=>o.value===state.selectedPerson)) state.selectedPerson="";
        restoreFilterValue();
        const selectedToday=getVisibleDays().findIndex(d=>d.date===getTodayDate());
        state.selectedDay=selectedToday>=0?selectedToday:0;

        applyTheme();

        bindEvents();

        bindStorageEvents();

        updateViewButtons();

        render();

        scrollToCurrentDay();
    };
})();

/* =========================================================
   KEYBOARD SHORTCUTS
========================================================= */

document.addEventListener(
    "keydown",
    event => {

        if (
            event.ctrlKey &&
            event.key === "f"
        ) {

            event.preventDefault();

            elements.searchInput?.focus();
        }

        if (
            event.key === "Escape" && !document.body.classList.contains("locked")
        ) {

            resetFilters();
        }
    }
);

/* =========================================================
   WINDOW RESIZE
========================================================= */

mobileViewport.addEventListener("change", () => {
    // Do not render the schedule before password unlock.
    if (document.body.classList.contains("locked")) return;
    updateViewButtons();
    renderCalendar();
});

/* =========================================================
   END OF FILE
========================================================= */
