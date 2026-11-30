const state = {
    selectedDay: 0,
    selectedPerson: "",
    mode: "calendar",
    theme: localStorage.getItem("theme") || "light"
};

const elements = {
    calendar: document.getElementById("calendar"),
    details: document.getElementById("details"),
    personFilter: document.getElementById("personFilter"),
    totalVisible: document.getElementById("totalVisible"),
    themeToggle: document.getElementById("themeToggle"),
    gridButton: document.getElementById("gridMode"),
    listButton: document.getElementById("listMode")
};

const WEEKDAYS = [
    "Пн",
    "Вт",
    "Ср",
    "Чт",
    "Пт",
    "Сб",
    "Нд"
];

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

function bindEvents() {

    elements.personFilter?.addEventListener(
        "change",
        () => {

            state.selectedPerson =
                elements.personFilter.value;

            state.selectedDay = 0;

            render();
        }
    );

    elements.gridButton?.addEventListener(
        "click",
        () => {

            state.mode = "calendar";

            updateViewButtons();

            render();
        }
    );

    elements.listButton?.addEventListener(
        "click",
        () => {

            state.mode = "list";

            updateViewButtons();

            render();
        }
    );

    elements.themeToggle?.addEventListener(
        "click",
        toggleTheme
    );

    bindBottomNavigation();
}

function applyTheme() {

    document.body.classList.remove(
        "dark",
        "light"
    );

    document.body.classList.add(
        state.theme
    );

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
        ).format(new Date());

    const index =
        days.findIndex(
            day => day.date === today
        );

    if (index >= 0) {

        state.selectedDay = index;
    }
}

function fillPeopleFilter() {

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

function getVisibleDays() {

    return days.filter(day => {

        return (
            !state.selectedPerson ||
            day.team.includes(
                state.selectedPerson
            )
        );
    });
}

function render() {

    renderCalendar();

    showDetails();
}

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
                        ${day.team.join(" • ")}
                    </div>

                    <span class="day-duty">
                        ${day.duty}
                    </span>

                </button>
            `;
        }
    );

    html += `</div>`;

    elements.calendar.innerHTML =
        html;

    bindDayButtons();
}

function bindDayButtons() {

    document
        .querySelectorAll(
            ".day"
        )
        .forEach(button => {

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
        });
}

function renderList(
    visibleDays
) {

    elements.calendar.innerHTML = `
        <div class="list-view">

            ${visibleDays.map(
                (
                    day,
                    index
                ) => `

                <button
                    class="
                        list-item
                        ${
                            state.selectedDay ===
                            index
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
            `
            ).join("")}

        </div>
    `;

    document
        .querySelectorAll(
            ".list-item"
        )
        .forEach(button => {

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
        });
}

function showDetails() {

    const visibleDays =
        getVisibleDays();

    if (!visibleDays.length) {
        return;
    }

    const day =
        visibleDays[
            state.selectedDay
        ];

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

                ${day.team.map(
                    member => `

                    <div class="member">

                        <div class="avatar">
                            ${member[0]}
                        </div>

                        <div class="member-name">
                            ${member}
                        </div>

                    </div>
                `
                ).join("")}

            </div>

            <div class="duty-box">

                <div class="duty-box__title">
                    Черговий на добу
                </div>

                <div class="duty-box__person">
                    ${day.duty}
                </div>

            </div>

        </div>
    `;
}

function updateCounter(
    visibleDays
) {

    const count =
        visibleDays.length;

    elements.totalVisible.textContent =
        `${count} ${getDaysWord(count)}`;
}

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
    ) return "день";

    if (
        count % 10 >= 2 &&
        count % 10 <= 4 &&
        !(count % 100 >= 12 &&
          count % 100 <= 14)
    ) return "дні";

    return "днів";
}

function bindBottomNavigation() {

    document
        .querySelectorAll(
            ".bottom-nav__item"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    document
                        .querySelectorAll(
                            ".bottom-nav__item"
                        )
                        .forEach(btn =>
                            btn.classList.remove(
                                "active"
                            )
                        );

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
        behavior:"smooth",
        block:"start"
    });
}
