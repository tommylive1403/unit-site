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

    statsTable:
        document.getElementById("statsTable"),

    totalVisible:
        document.getElementById("totalVisible"),

    peopleCount:
        document.getElementById("peopleCount"),

    dutyCount:
        document.getElementById("dutyCount"),

    selectedInfo:
        document.getElementById("selectedInfo"),

    daysCount:
        document.getElementById("daysCount"),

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

document.addEventListener(
    "DOMContentLoaded",
    init
);

function init() {

    detectCurrentDay();

    fillPeopleFilter();

    applyTheme();

    bindEvents();

    updateViewButtons();

    render();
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

            state.mode =
                "calendar";

            updateViewButtons();

            renderCalendar();
        }
    );

    elements.listButton?.addEventListener(
        "click",
        () => {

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

function applyTheme() {

    document.body.classList.toggle(
        "dark",
        state.theme === "dark"
    );

    if (!elements.themeToggle) {
        return;
    }

    elements.themeToggle.textContent =
        state.theme === "dark"
            ? "☀️"
            : "🌙";
}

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
            day.team.includes(
                state.selectedPerson
            );

        const searchMatch =
            !search ||
            day.team.some(person =>
                person
                    .toLowerCase()
                    .includes(search)
            ) ||
            day.duty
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

    const people = [
        ...new Set(
            days.flatMap(
                day => day.team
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

    elements.gridButton?.classList.toggle(
        "active",
        state.mode === "calendar"
    );

    elements.listButton?.classList.toggle(
        "active",
        state.mode === "list"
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

    renderStats();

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
        state.mode === "list"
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

    visibleDays.forEach(
        (
            day,
            index
        ) => {

            const selected =
                state.selectedDay ===
                index;

            const isToday =
                day.date ===
                today;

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

                    <span class="day-duty">
                        ${day.duty}
                    </span>

                    <div class="day-members">
                        ${day.team.join(", ")}
                    </div>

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
                                    ${day.date}
                                </div>

                                <div class="list-item__crew">
                                    ${day.team.join(", ")}
                                </div>

                                <div class="list-item__duty">
                                    ${day.duty}
                                </div>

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
                ${day.date}
            </h3>

            <p>
                ${day.weekday}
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
                        ${day.duty}
                    </div>

                </div>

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
                                member.charAt(
                                    0
                                )
                            }
                        </div>

                        <div class="member-name">
                            ${member}
                        </div>

                    </div>

                `;
            }
        )
        .join("");
}

/* =========================================================
   STATISTICS
========================================================= */

function buildStats() {

    const stats = {};

    days.forEach(day => {

        day.team.forEach(
            person => {

                if (
                    !stats[person]
                ) {

                    stats[
                        person
                    ] = {

                        shifts: 0,

                        duties: 0
                    };
                }

                stats[
                    person
                ].shifts++;

                if (
                    day.duty ===
                    person
                ) {

                    stats[
                        person
                    ].duties++;
                }
            }
        );
    });

    return stats;
}

/* =========================================================
   STATS RENDER
========================================================= */

function renderStats() {

    const stats =
        buildStats();

    updateStatCounters(
        stats
    );

    renderStatsTable(
        stats
    );
}

/* =========================================================
   STAT CARDS
========================================================= */

function updateStatCounters(
    stats
) {

    if (
        elements.daysCount
    ) {

        elements.daysCount.textContent =
            days.length;
    }

    if (
        elements.peopleCount
    ) {

        elements.peopleCount.textContent =
            Object.keys(
                stats
            ).length;
    }

    if (
        elements.selectedInfo
    ) {

        elements.selectedInfo.textContent =
            state.selectedPerson ||
            "Усі";
    }

    if (
        elements.dutyCount
    ) {

        elements.dutyCount.textContent =
            days.filter(
                day =>
                    day.duty
            ).length;
    }
}

/* =========================================================
   STATS TABLE
========================================================= */

function renderStatsTable(
    stats
) {

    const rows =
        Object.entries(
            stats
        )
            .sort(
                (
                    a,
                    b
                ) =>
                    b[1]
                        .shifts -
                    a[1]
                        .shifts
            )
            .map(
                (
                    [
                        person,
                        info
                    ]
                ) => {

                    const ratio =
                        info.shifts
                            ? Math.round(
                                  (
                                      info.duties /
                                      info.shifts
                                  ) *
                                      100
                              )
                            : 0;

                    return `
                        <tr>

                            <td>
                                ${person}
                            </td>

                            <td>
                                ${info.shifts}
                            </td>

                            <td>
                                ${info.duties}
                            </td>

                            <td>
                                ${ratio}%
                            </td>

                        </tr>
                    `;
                }
            )
            .join("");

    elements.statsTable.innerHTML = `

        <table class="table">

            <thead>

                <tr>

                    <th>
                        Співробітник
                    </th>

                    <th>
                        Змін
                    </th>

                    <th>
                        Добових
                    </th>

                    <th>
                        Частка
                    </th>

                </tr>

            </thead>

            <tbody>

                ${rows}

            </tbody>

        </table>

    `;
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

        detectCurrentDay();

        fillPeopleFilter();

        restoreFilterValue();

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
            event.key === "Escape"
        ) {

            resetFilters();
        }
    }
);

/* =========================================================
   WINDOW RESIZE
========================================================= */

window.addEventListener(
    "resize",
    () => {

        if (
            state.mode ===
            "calendar"
        ) {
            return;
        }
    }
);

/* =========================================================
   END OF FILE
========================================================= */