/**
 * Creates the timetable element and manages expansion logic.
 * Logs every property change and toggle state.
 */
function createTimetableElement(fullData) {
    console.log("[Change Log] Component created. Data loaded:", fullData);

    const container = document.createElement('div');
    container.id = 'gemini-timetable-root';
    container.className = 'p-3 bg-white rounded-4 shadow-sm border';
    container.style.maxWidth = '450px';
    container.style.fontFamily = 'sans-serif';

    let currentDay = 'MON';

    const renderClasses = (day) => {
        console.log(`[Change Log] Re-rendering class list for: ${day}`);
        const dayData = fullData[day] || [];
        const listWrapper = container.querySelector('#timetable-list-wrapper');
        listWrapper.innerHTML = '';

        dayData.forEach((item) => {
            const card = document.createElement('div');
            card.className = 'border rounded-4 mb-3 overflow-hidden';
            card.style.backgroundColor = '#fcfdfe';
            card.style.cursor = 'pointer';
            card.style.transition = 'all 0.3s ease-in-out';

            card.innerHTML = `
                <div class="d-flex align-items-center p-3 main-row">
                    <div class="rounded-circle d-flex align-items-center justify-content-center me-3" 
                         style="width: 50px; height: 50px; background: #f1f3f7; flex-shrink: 0;">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#5d7290" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
                    </div>
                    <div class="flex-grow-1">
                        <div class="fw-bold text-dark" style="font-size: 15px; line-height: 1.2;">${item.name}</div>
                        <div class="text-muted small mt-1">${item.start} - ${item.end}</div>
                    </div>
                    <div class="arrow-icon ms-2" style="transition: transform 0.3s">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2d4367" stroke-width="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>
                    </div>
                </div>
                <div class="details-pane" style="max-height: 0; overflow: hidden; transition: max-height 0.3s ease; background: #f8f9fa;">
                    <div class="px-3 pb-3 pt-2 small text-secondary border-top" style="border-style: dashed !important; border-top-color: #dee2e6 !important;">
                        <div class="mb-2">
                            <span class="text-uppercase fw-bold text-muted" style="font-size: 10px;">Faculty</span><br>
                            <span class="text-dark">${item.facultyName}</span>
                        </div>
                        <div class="mb-2">
                            <span class="text-uppercase fw-bold text-muted" style="font-size: 10px;">Venue</span><br>
                            <span class="text-dark">${item.venue}</span>
                        </div>
                        <div class="d-flex justify-content-between">
                            <div>
                                <span class="text-uppercase fw-bold text-muted" style="font-size: 10px;">Slot</span><br>
                                <span class="text-dark">${item.slot}</span>
                            </div>
                            <div class="text-end">
                                <span class="text-uppercase fw-bold text-muted" style="font-size: 10px;">Code</span><br>
                                <span class="text-dark">${item.courseCode}</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            card.onclick = () => {
                const pane = card.querySelector('.details-pane');
                const arrow = card.querySelector('.arrow-icon');
                const isExpanding = pane.style.maxHeight === '0px' || pane.style.maxHeight === '';

                console.log(`[Change Log] Toggling ${item.name}: ${isExpanding ? 'Expanding' : 'Collapsing'}`);

                if (isExpanding) {
                    console.log(`[Change Log] Setting maxHeight to ${pane.scrollHeight}px and overflow to hidden for animation`);
                    pane.style.maxHeight = pane.scrollHeight + "px";
                    arrow.style.transform = 'rotate(180deg)';
                    card.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                    
                    // Set overflow to visible after transition completes to prevent clipping
                    setTimeout(() => {
                        if (pane.style.maxHeight !== '0px') {
                            console.log("[Change Log] Animation finished: Setting details-pane overflow to visible");
                            pane.style.overflow = 'visible';
                        }
                    }, 300);
                } else {
                    console.log("[Change Log] Setting overflow back to hidden for collapse animation");
                    pane.style.overflow = 'hidden';
                    pane.style.maxHeight = '0px';
                    arrow.style.transform = 'rotate(0deg)';
                    card.style.boxShadow = 'none';
                }
            };

            listWrapper.appendChild(card);
        });
    };

    // UI Header & Navigation
    const header = document.createElement('div');
    header.innerHTML = `<h5 class="text-center fw-bold mb-3">Time Table</h5>`;
    
    const nav = document.createElement('div');
    nav.className = 'd-flex justify-content-between mb-4';
    
    const days = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
    days.forEach(day => {
        const btn = document.createElement('div');
        btn.innerText = day;
        btn.className = 'day-tab d-flex align-items-center justify-content-center rounded-pill';
        btn.style.cssText = `width:55px; height:65px; cursor:pointer; font-size:13px; font-weight:600; transition: 0.3s;`;
        
        const applyBtnStyles = (active) => {
            btn.style.backgroundColor = active ? '#98a6b9' : '#f0f2f5';
            btn.style.color = active ? '#1a2b48' : '#8c98a9';
            btn.style.boxShadow = active ? '0 4px 8px rgba(0,0,0,0.1)' : 'none';
        };

        applyBtnStyles(day === currentDay);

        btn.onclick = () => {
            console.log(`[Change Log] Day switch: ${currentDay} -> ${day}`);
            currentDay = day;
            container.querySelectorAll('.day-tab').forEach((b, i) => applyBtnStyles(days[i] === currentDay));
            renderClasses(day);
        };
        nav.appendChild(btn);
    });

    const listWrapper = document.createElement('div');
    listWrapper.id = 'timetable-list-wrapper';

    const footer = document.createElement('div');
    footer.className = 'mt-3 p-2 rounded-3 text-center text-white small';
    footer.style.backgroundColor = '#2d4367';
    footer.innerText = `Last Sync: 22-12-2025 07:52 PM`;

    container.appendChild(header);
    container.appendChild(nav);
    container.appendChild(listWrapper);
    container.appendChild(footer);

    renderClasses(currentDay);
    
    return container;
}