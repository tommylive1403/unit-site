/* =========================================================
   STATE
========================================================= */

const state = {
    selectedDay: 0,
    selectedPerson: "",
    mode: "calendar",
    theme: localStorage.getItem("theme") || "light"
};

/* =========================================================
   ELEMENTS
========================================================= */

const elements = {

    calendar:
        document.getElementById(
            "calendar"
        ),

    details:
        document.getElementById(
            "details"
        ),

    personFilter:
        document.getElementById(
            "personFilter"
        ),

    themeToggle:
        document.getElementById(
            "themeToggle"
        ),

    totalVisible:
        document.getElementById(
            "totalVisible"
        ),

    gridButton:
        document.getElementById(
            "gridMode"
        ),

    listButton:
        document.getElementById(
            "listMode"
        )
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
   START
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    init
);

function init() {

    if (
        typeof days === "undefined" ||
        !Array.isArray(days)
    ) {

        console.error(
            "days масив не знайдено"
        );

        return;
    }

    restoreState();

    detectCurrentDay();

    fillPeopleFilter();

    applyTheme();

    bindEvents();

    updateViewButtons();

    render();
}

/* =========================================================
   EVENTS
========================================================= */

function bindEvents() {

    elements.personFilter
        ?.addEventListener(
            "change",
            handlePersonChange
        );

    elements.gridButton
        ?.addEventListener(
            "click",
            enableGridMode
        );

    elements.listButton
        ?.addEventListener(
            "click",
            enableListMode
        );

    elements.themeToggle
        ?.addEventListener(
            "click",
            toggleTheme
        );

    bindBottomNavigation();
}

function handlePersonChange() {

    state.selectedPerson =
        elements.personFilter.value;

    state.selectedDay = 0;

    saveState();

    render();
}

function enableGridMode() {

    state.mode = "calendar";

    saveState();

    updateViewButtons();

    renderCalendar();
}

function enableListMode() {

    state.mode = "list";

    saveState();

    updateViewButtons();

    renderCalendar();
}

/* =========================================================
   THEME
========================================================= */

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

function applyTheme() {

    document.body.classList.toggle(
        "dark",
        state.theme === "dark"
    );

    if (
        elements.themeToggle
    ) {

        elements.themeToggle.textContent =
            state.theme === "dark"
                ? "☀️"
                : "🌙";
    }
}

/* =========================================================
   STORAGE
========================================================= */

function saveState() {

    localStorage.setItem(
        "schedule-mode",
        state.mode
    );

    localStorage.setItem(
        "schedule-person",
        state.selectedPerson
    );
}

function restoreState() {

    const savedMode =
        localStorage.getItem(
            "schedule-mode"
        );

    const savedPerson =
        localStorage.getItem(
            "schedule-person"
        );

    if (
        savedMode === "calendar" ||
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

    const currentIndex =
        days.findIndex(
            day =>
                day.date === today
        );

    if (
        currentIndex >= 0
    ) {

        state.selectedDay =
            currentIndex;
    }
}

/* =========================================================
   FILTER
========================================================= */

function fillPeopleFilter() {

    if (
        !elements.personFilter
    ) {
        return;
    }

    const people = [
        ...new Set(
            days.flatMap(
                day => day.team
            )
        )
    ]
    .sort(
        (a, b) =>
            a.localeCompare(
                b,
                "uk"
            )
    );

    people.forEach(
        person => {

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                person;

            option.textContent =
                person;

            if (
                state.selectedPerson ===
                person
            ) {

                option.selected =
                    true;
            }

            elements.personFilter
                .appendChild(
                    option
                );
        }
    );
}

/* =========================================================
   DATA
========================================================= */

function getVisibleDays() {

    return days.filter(
        day => {

            return (
                !state.selectedPerson ||
                day.team.includes(
                    state.selectedPerson
                )
            );
        }
    );
}

/* =========================================================
   MAIN RENDER
========================================================= */

function render() {

    renderCalendar();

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
                        ${
                            selected
                                ? "selected"
                                : ""
                        }
                        ${
                            isToday
                                ? "today"
                                : ""
                        }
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
   DAY EVENTS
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
   LIST EVENTS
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
        `${count} ${getDaysWord(count)}`;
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
                    Дані відсутні
                </p>

            </div>

        `;

        return;
    }

    const day =
        visibleDays[
            state.selectedDay
        ] || visibleDays[0];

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
                    Склад зміни
                </span>

                ${renderCrew(day.team)}

            </div>

            <div class="details-section">

                <div class="duty-box">

                    <div class="duty-box__title">
                        Черговий на добу
                    </div>

                    <div class="duty-box__person">
                        ${day.duty}
                    </div>

                </div>

            </div>

        </div>

    `;
}

/* =========================================================
   CREW
========================================================= */

function renderCrew(team) {

    return team
        .map(
            member => `

                <div class="member">

                    <div class="avatar">
                        ${member.charAt(0)}
                    </div>

                    <div class="member-name">
                        ${member}
                    </div>

                </div>

            `
        )
        .join("");
}

/* =========================================================
   MOBILE NAVIGATION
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

    const sections = {

        calendar:
            document.querySelector(
                ".calendar-card"
            ),

        details:
            document.getElementById(
                "details"
            ),

        search:
            document.querySelector(
                ".toolbar"
            )
    };

    const target =
        sections[section];

    if (!target) {
        return;
    }

    target.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

/* =========================================================
   VIEW BUTTONS
========================================================= */

function updateViewButtons() {

    elements.gridButton
        ?.classList.toggle(
            "active",
            state.mode === "calendar"
        );

    elements.listButton
        ?.classList.toggle(
            "active",
            state.mode === "list"
        );
}

/* =========================================================
   HELPERS
========================================================= */

function getSelectedDay() {

    const visibleDays =
        getVisibleDays();

    if (!visibleDays.length) {
        return null;
    }

    return (
        visibleDays[
            state.selectedDay
        ] ||
        visibleDays[0]
    );
}

function validateData() {

    return (
        typeof days !==
            "undefined" &&
        Array.isArray(days)
    );
}

/* =========================================================
   KEYBOARD
========================================================= */

document.addEventListener(
    "keydown",
    event => {

        if (
            event.key ===
            "Escape"
        ) {

            state.selectedPerson =
                "";

            if (
                elements.personFilter
            ) {

                elements.personFilter.value =
                    "";
            }

            render();
        }
    }
);

/* =========================================================
   FINISH
========================================================= */

window.addEventListener(
    "load",
    () => {

        if (
            !validateData()
        ) {

            console.error(
                "Помилка: data.js не завантажений"
            );

            return;
        }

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
);
