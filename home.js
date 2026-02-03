//the map that stores all the slot names to the classnumbers
const classDetailMap=new Map();
let timeTableSetAlready=false;
localStorage.setItem("currentlyCountingOD",false);
localStorage.setItem("classesLeftToCount",0);
localStorage.setItem("OD",0);


//styling script injection

const vitianccGlobalStyle = `
    :root {
        --v-primary: #5d7291;
        --v-border: #e9ecef;
        --v-card-bg: #ffffff;
        --v-shadow: 0 4px 12px rgba(0,0,0,0.06);
        --v-radius: 16px;
        --v-text-dark: #2d3748;
    }

    /* 1. STANDARDIZED CARD */
    .v-card-standard {
        background: var(--v-card-bg) !important;
        border: 1px solid var(--v-border) !important;
        border-radius: var(--v-radius) !important;
        box-shadow: var(--v-shadow);
        transition: all 0.3s ease;
        display: flex;
        flex-direction: column;
        overflow: hidden; /* Ensures clean corners */
    }

    /* 2. TIMETABLE SPECIFIC FIXES */
    /* This specific ID rule prevents the card from stretching to match the left column */
    #vitiancc_like_timetable {
        height: fit-content !important; 
        min-height: 0 !important;
        align-self: flex-start !important; 
        margin-bottom: 20px !important;
    }

    .timetable-card { 
        background: var(--v-card-bg);
        border: 1px solid var(--v-border); 
        border-radius: 12px; 
        margin-bottom: 12px; 
        transition: all 0.2s ease;
        overflow: hidden; 
    }

    .timetable-card.open { 
        box-shadow: var(--v-shadow);
        border-color: var(--v-primary);
    }

    /* Scrollable area - removed fixed height limits */
    .timetable-scroll {
        width: 100%;
        height: auto;
        max-height: 600px; /* Safety cap so it doesn't go off-screen if fully open */
        overflow-y: auto;
    }
    
    .timetable-scroll::-webkit-scrollbar { width: 4px; }
    .timetable-scroll::-webkit-scrollbar-thumb { background-color: #cbd5e0; border-radius: 4px; }

    .main-row { cursor: pointer; padding: 12px 16px; }

    .icon-box {
        width: 45px; height: 45px; background: #f1f3f7; border-radius: 12px;
        display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }

    /* 3. ACCORDION ANIMATION */
    .details-pane {
        display: grid;
        grid-template-rows: 0fr;
        transition: grid-template-rows 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .details-pane.open { grid-template-rows: 1fr; }
    
    .inner-details-pane {
        overflow: hidden; background: rgba(0,0,0,0.02); padding: 0 15px;
    }
    .inner-content-wrapper { padding: 12px 0; border-top: 1px dashed var(--v-border); }

    /* 4. TABLE & GENERAL UTILS */
    .v-table { font-size: 0.85rem !important; border-radius: var(--v-radius); overflow: hidden; }
    .v-table thead th { background-color: var(--v-primary) !important; color: white !important; padding: 12px !important; border: none !important; }
    .v-table td { vertical-align: middle !important; padding: 10px !important; border-bottom: 1px solid var(--v-border) !important; }
    
    /* 5. GAUGE CARD FIX (Apply this class to your charts container) */
    .gauge-card-container {
        display: flex; 
        justify-content: space-around; 
        align-items: center; 
        padding: 20px;
    }
`;
const injectStyles = (css) => {
    const style = document.createElement('style');
    style.id = 'vitian-consistent-styles';
    style.textContent = css;
    
    // Check if head exists, otherwise wait or use documentElement
    if (document.head) {
        document.head.appendChild(style);
    } else {
        const root = document.documentElement;
        root.appendChild(style);
    }
};


//function to scrape the semester id
function callForSemId(csrf,regNum)
{
    if(!csrf || !regNum)return;
    window.postMessage(
    {
        type: "getSemId",
        payload: { crsf: csrf, regNum: regNum }
    }, "*");
}
//call for attendance and timetable
const callAtt_TimeTable=(csrf,regNum)=>
{
    if (csrf && regNum) {
        const currentSem= localStorage.getItem("SemId");
        if(!currentSem)return;
        window.postMessage({
            type: "getAttendance",
            payload: { crsf: csrf, regNum: regNum ,semester:currentSem}
        }, "*");
        window.postMessage({
            type: "getTimeTable",
            payload: { crsf: csrf, regNum: regNum,semester:currentSem }
        }, "*");
    }
}
const scrapeAndCall = (intervalId) => {
    const csrf = document.querySelector('input[name="_csrf"]')?.value;
    const regNum = document.querySelector('input[name="authorizedID"], #authorizedID')?.value;
    localStorage.setItem("_csrf",csrf);
    localStorage.setItem("regNum",regNum);
    if (csrf && regNum) {
        clearInterval(intervalId);
        callForSemId(csrf,regNum);
    }
}
window.addEventListener("load",()=>
{
    const intervalId=setInterval(() => {
        scrapeAndCall(intervalId);
    }, 100);
})
const checkIfHome=(records,observer)=>
    {
        const homeExclusiveElement=document.getElementById("course-data");
        if(homeExclusiveElement==null || homeExclusiveElement.classList.contains("refurbished"))return;
        injectStyles(vitianccGlobalStyle);
        // console.log("currently in HomePage");
        homeExclusiveElement.classList.add("refurbished");
        setupQuickAction();
        styleCGPACard();
        reorderLayout();
        const intervalId=setInterval(()=>{scrapeAndCall(intervalId)},250);
    }
window.addEventListener("message",(e)=>
    {
        if(e.source !== window)return;
        if(e.data.type==="semIDPackage")
        {
            parseSemId(e.data.payload);
            callAtt_TimeTable(localStorage.getItem("_csrf"),localStorage.getItem("regNum"));
        }
        else if(e.data.type==="ATTENDANCE_PACKAGE")
        {
            // console.log(e.data.payload);
            processShowAttendanceOnHomePage(e.data.payload);
        }
        else if(e.data.type==="TIME_TABLE_PACKAGE")
        {
            // console.log(e.data.payload);
            if(timeTableSetAlready)
            {
                return;
            }
            else timeTableSetAlready=true;
            processShowTimeTable(e.data.payload);
        }
        else if(e.data.type==="attendancePerClass")
        {
            const isCounting=localStorage.getItem("currentlyCountingOD")==="true"?true:false;
            if(isCounting)
            {
                let currentNumberForClass=parseInt(localStorage.getItem("classesLeftToCount"));
                // console.log(`${currentNumberForClass} is counted`);
                currentNumberForClass--;
                localStorage.setItem("classesLeftToCount",currentNumberForClass);
                countOD(e.data.payload);
                if(currentNumberForClass===0)localStorage.setItem("currentlyCountingOD",false);
            }
            else {displayDetailedAttendance(e.data.payload);}
        }
    });
            
function processShowAttendanceOnHomePage(attendanceTable)
{
    //will be parsed in the future
    // console.log("attendance render triggered");
    const customTable=processRestructureAttendance(attendanceTable);
    const displayElement=document.getElementById("course-data");
    displayElement.innerHTML="";
    displayElement.prepend(customTable);
}
const homeChecker=new MutationObserver(checkIfHome);
homeChecker.observe(document,{childList:true,subtree:true});

//function to restructure the recieved timetable data into readable data
function processRestructureAttendance(table)
{
    let totalClassesHeld=0;
    let totalClassesAttended=0;
    const placeHolder=document.createElement("div");
    const finishedTable=document.createElement("table");
    const output=document.createElement("div");
    const heading=document.getElementById("course-data").querySelector(".card-header.d-flex.flex-column.flex-md-row.primaryBorderTop");
    heading.querySelector("span").textContent="CURRENT SEMESTER ATTENDANCE DETAIL";
    placeHolder.innerHTML=table;
    output.classList.add("table-responsive","card-body","small","courseData","overflow-scroll");
    output.innerHTML="";
    output.appendChild(heading);
    output.appendChild(finishedTable);
    finishedTable.setAttribute("style","background-color: #fff; border: 1px solid #ddd; font-size: 12px; padding: 4px; text-align: center;");
    finishedTable.className = "table table-hover v-table mt-3"; // Added v-table
    finishedTable.removeAttribute("style"); // Remove inline conflict
    finishedTable.innerHTML = `
    <thead>
        <tr>                                          
            <th class="text-center">Course</th>                                              
            <th class="text-center">Attended</th>                                                
            <th class="text-center">Total</th>
            <th class="text-center">%</th>
            <th class="text-center">Status</th>
            <th class="text-center">Action</th>
        </tr>
    </thead>`;
    const rows=placeHolder.querySelectorAll("tr");
    rows.forEach((row,rowCount) => {
        if(rowCount===0)return;
        const columns=row.querySelectorAll("td");
        if(columns.length === 1)return;
        const courseId=columns[1].textContent;
        const courseName=columns[2].textContent;
        const attendedClasses=columns[9].textContent;
        totalClassesAttended+=parseInt(attendedClasses);
        const totalClasses=columns[10].textContent;
        totalClassesHeld+=parseInt(totalClasses);
        const attendancePercentage=columns[11].textContent;
        const action=columns[13];
        const jsFunction=action.querySelector("a").onclick.toString();
        const parsedFunctionJS=jsFunction.split("\'");
        const classNumber=parsedFunctionJS[1].replaceAll("\'","");
        const slotNumber=parsedFunctionJS[3].replaceAll("\'","");
        classDetailMap.set(classNumber,slotNumber);
        row.innerHTML="";
        for(let i=0;i<6;i++)
        {
            const column=document.createElement("td");
            column.className = "text-center";
            let placeHolderHTML;
            switch(i)
            {
                case 0:
                    placeHolderHTML=`${courseId}-${courseName}`;
                    break;
                case 1:
                    placeHolderHTML=attendedClasses;
                    break;
                case 2:
                    placeHolderHTML=totalClasses;
                    break;
                case 3:
                    placeHolderHTML=attendancePercentage;
                    break;
                
                case 4:
                    const intAP=parseFloat(attendancePercentage);
                    if(intAP>=75)
                    {
                        const classNumber=Math.floor(((attendedClasses/3)*4)-totalClasses);
                        if(classNumber!==0){
                            placeHolderHTML=`<span class="text-success fw-bold">can skip ${classNumber}</span>`;
                        }
                        else{
                            placeHolderHTML=`<span class="text-success fw-bold">you cannot skip </span>`;
                        }
                    }
                    else if(intAP===75)
                    {
                        placeHolderHTML=`<span class="text-success fw-bold">Perfect Attendance</span>`;
                    }
                    else
                    {
                        const classNumber=Math.floor(((parseInt(totalClasses)-parseInt(attendedClasses))*4)-parseInt(totalClasses));
                        placeHolderHTML=`<span class="text-danger fw-bold">need ${classNumber} class</span>`;
                    }
                    break;
                default:
                    placeHolderHTML="View";
                    column.addEventListener("click",(e)=>{
                        callForDetailAttendance(classNumber,slotNumber);
                    });
                    column.addEventListener("mouseover",()=>
                    {
                        column.style.color="#391ebeff";
                    });
                    column.addEventListener("mouseleave",()=>
                    {
                        column.style.color="#000000";
                    });


            }
            if(placeHolderHTML!=="-")
            {
                column.innerHTML=`<p style="margin: 0px;">${placeHolderHTML}</p>`;
                row.appendChild(column);
            }
        }
        finishedTable.appendChild(row);
    }); 
    displayTotalAttendance(totalClassesAttended,totalClassesHeld)
    ODCounter(classDetailMap);
    return output;
}
//function to display timetable on homepage
function processShowTimeTable(timetable)
{
    const target=document.querySelector(".row.p-1.p-md-2.p-lg-3");
    const headerForTimeTable=document.createElement("div");
    headerForTimeTable.class="card-header d-flex flex-column flex-md-row primaryBorderTop";
    headerForTimeTable.innerHTML= document.querySelector(".card-header.d-flex.flex-column.flex-md-row.primaryBorderTop")?.innerHTML;
    headerForTimeTable.children[0].innerHTML="CURRENT SEMESTER TIME TABLE";
    const fullyBuiltTimeTable=parseTimeTableElement(timetable);
    fullyBuiltTimeTable.insertBefore(headerForTimeTable,fullyBuiltTimeTable.children[0]);
    if ( typeof reorderLayout === 'function') 
    {
            reorderLayout(fullyBuiltTimeTable);
    }else 
    {
        const target = document.querySelector(".row.p-1.p-md-2.p-lg-3");
        if (target) target.insertBefore(fullyBuiltTimeTable, target.children[1]);
    }
}
//function to map course codes to course names
function mapCourseName(timeTableElement){
    // console.log(timeTableElement);
    const courseDetailTable=timeTableElement.querySelector("table");
    const rows=courseDetailTable.querySelectorAll("tbody tr");

    // set and find the reference table to later use to match course codes to coursenames
    const referenceTable=new Map();
    rows.forEach((row,rowindex)=>
    {
        if(rowindex<1)return;
        const column=row.querySelectorAll("td");
        if(column.length<2)return;
        const courseNameRAW=column[2].textContent.replaceAll("\t","");
        const parsedCourseName=courseNameRAW.split("-");
        const courseCode=parsedCourseName[0].trim();
        const courseName=parsedCourseName[1].split("\n")[0].trim();
        const facultyRawName=column[8].textContent.replaceAll("\t","").replaceAll("\n"," ").trim();
        referenceTable.set(courseCode,{name:courseName,facultyName:facultyRawName});
    });
    return referenceTable;
}
//function to create the usable element from the normal time table
const parseTimeTableElement=(timeTable)=>
{
    const placeHolderElement=document.createElement("div");
    const timeTableObj=createTimeTableObj(timeTable);
    const timeTableElement=createTimeTableLikeApp(timeTableObj);
    return timeTableElement;
}
//function to make the smart complicated timetabel object
function createTimeTableObj(rawHTML)
{
    const placeHolder=document.createElement("div");
    placeHolder.innerHTML=rawHTML;
    const table=placeHolder.querySelector("#timeTableStyle");
    const referenceTable=mapCourseName(placeHolder);
    let dayCount=0;
    const output={
        "MON":[],
        "TUE":[],
        "WED":[],
        "THU":[],
        "FRI":[],
    }
    const rows=table.querySelectorAll("tr");
    rows.forEach((row,rowCount) => {
        // if(rowCount<4)console.log(row.textContent.replaceAll("\t","").replaceAll("\n"," "));
        if(rowCount<4 || rowCount>13)return;
        const columns=row.querySelectorAll("td");
        if(columns.length===15)dayCount++;
        let currentDay;
        switch(dayCount)
        {
            case 1:
                currentDay="MON";
                break;
            case 2:
                currentDay="TUE";
                break;
            case 3:
                currentDay="WED";
                break;
            case 4:
                currentDay="THU";
                break;
            case 5:
                currentDay="FRI";
                break;
            default:
                currentDay="MON";
                break;
        }
        let labsecond=false;
        columns.forEach((column,columnCount) => {
            // console.log(` ${columnCount} : ${column.textContent}`);
            if(labsecond){
                labsecond=false;
                return;
            }
            const numeralSlot=parseInt(14-(columns.length-columnCount));
            if(column.getAttribute("bgcolor")==="#CCFF33"){
                const classDetails=column.textContent.split("-");
                let slot=classDetails[0];
                let classID=classDetails[1];
                let type=(classDetails[2]=="LO")?"Lab":"Theory";
                let building=classDetails[3];
                let room=classDetails[4];
                const nameOfClassAndFaculty=referenceTable.get(classID);
                const classNameText = nameOfClassAndFaculty.name;
                const facultyName=nameOfClassAndFaculty.facultyName;
                const startTime=(type==="Lab")?window.labSlotTimingStart[numeralSlot]:window.theorySlotTimingStart[numeralSlot];
                const endTime=(type==="Lab")?window.labSlotTimingEnd[numeralSlot+1]:window.theorySlotTimingEnd[numeralSlot];
                //to skip the next half of the lab and for it to not count as two
                if(type==="Lab")labsecond=true;
                // console.log(`${classNameText} => startTime : ${startTime} endTime : ${endTime}`);
                const classInstance={
                    "name":classNameText,
                    "courseCode":classID,
                    "facultyName":facultyName,
                    "start":startTime,
                    "end":endTime,
                    "slot":slot,
                    "classID":classID,
                    "type":type,
                    "venue":`${building}-${room}`
                }
                output[currentDay].push(classInstance);
            }
        });
        sortClasses(output[currentDay]);
    });
    // console.log(output);
    return output;
}
//function to sort classes in the day by start time
function sortClasses(dayArray)
{
    dayArray.sort((a,b)=>
    {
        if(a.start>b.start)return 1;
        if(a.start<b.start)return -1;
    })
}


function createTimeTableLikeApp(timeTableObj) {
    const container = document.createElement("div");
    container.id = "vitiancc_like_timetable";
    // Using v-card-standard ensures it matches the gauges
    container.className = "v-card-standard p-4 mt-3 mb-4"; 
    container.style.maxWidth = '450px';
    container.style.fontFamily = "Inter, system-ui, sans-serif";

    let currentDay = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][new Date().getDay()];
    if (currentDay === "SUN" || currentDay === "SAT") currentDay = "MON";

    // 1. Header
    const header = document.createElement("h6");
    header.className = "fw-bold mb-3 text-uppercase";
    header.style.letterSpacing = "1px";
    header.innerText = "Schedule";

    // 2. Navigation
    const nav = document.createElement("div");
    nav.id = "day-nav";
    nav.className = "d-flex justify-content-between mb-3";
    const days = ["MON", "TUE", "WED", "THU", "FRI"];
    
    // 3. Scrollable Content Wrapper
    const listWrapper = document.createElement("div");
    listWrapper.id = "timetable-of-the-day";
    listWrapper.className = "timetable-scroll"; // THIS CLASS HANDLES THE AUTO-HEIGHT

    const displayClasses = (day) => {
        listWrapper.innerHTML = "";
        const dayData = timeTableObj[day] || [];

        if (dayData.length === 0) {
            listWrapper.innerHTML = `<div class="text-center p-4 text-muted small">No classes scheduled.</div>`;
            return;
        }

        dayData.forEach(classData => {
            const card = document.createElement("div");
            card.className = "timetable-card";
            card.innerHTML = `
                <div class="d-flex align-items-center main-row">
                    <div class="icon-box me-3">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--v-primary)" stroke-width="2">
                            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                        </svg>
                    </div>
                    <div class="flex-grow-1">
                        <div class="fw-bold text-dark" style="font-size: 14px;">${classData.name}</div>
                        <div class="text-muted" style="font-size: 12px;">${classData.start} — ${classData.end}</div>
                    </div>
                    <div class="arrow-icon ms-2">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6c757d" stroke-width="2.5">
                            <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                    </div>
                </div>
                <div class="details-pane">
                    <div class="inner-details-pane">
                        <div class="inner-content-wrapper">
                            <div class="row g-2">
                                <div class="col-6">
                                    <label class="text-uppercase fw-bold text-muted d-block" style="font-size: 9px;">Faculty</label>
                                    <span class="text-dark small">${classData.facultyName}</span>
                                </div>
                                <div class="col-6">
                                    <label class="text-uppercase fw-bold text-muted d-block" style="font-size: 9px;">Venue</label>
                                    <span class="text-dark small">${classData.venue}</span>
                                </div>
                                <div class="col-6">
                                    <label class="text-uppercase fw-bold text-muted d-block" style="font-size: 9px;">Slot</label>
                                    <span class="text-dark-emphasis fw-medium small">${classData.slot}</span>
                                </div>
                                <div class="col-6 text-end">
                                    <span class="badge bg-light text-dark border">${classData.courseCode}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>`;
            
            // Toggle Logic
            const headerRow = card.querySelector(".main-row");
            const arrow = card.querySelector(".arrow-icon");
            const pane = card.querySelector(".details-pane");

            headerRow.onclick = () => {
                const isOpen = card.classList.toggle("open");
                pane.classList.toggle("open");
                arrow.style.transform = isOpen ? "rotate(180deg)" : "rotate(0deg)";
                arrow.style.transition = "transform 0.3s ease";
            };

            listWrapper.appendChild(card);
        });
    };

    // Build Nav Buttons
    const applyBtnStyles = (btn, isActive) => {
        if (isActive) {
            btn.style.backgroundColor = "var(--v-primary)";
            btn.style.color = "#ffffff";
            btn.style.boxShadow = "var(--v-shadow)";
            btn.style.border = "none";
        } else {
            btn.style.backgroundColor = "transparent";
            btn.style.color = "var(--v-text-dark, #6c757d)";
            btn.style.border = "1px solid var(--v-border)";
            btn.style.boxShadow = "none";
        }
    };

    days.forEach(day => {
        const btn = document.createElement("div");
        btn.innerText = day;
        btn.className = 'd-flex align-items-center justify-content-center rounded-pill';
        btn.style.cssText = `width: 50px; height: 40px; cursor: pointer; font-size: 12px; font-weight: 600; transition: all 0.2s ease;`;
        
        applyBtnStyles(btn, day === currentDay);
        
        btn.onclick = () => {
            currentDay = day;
            Array.from(nav.children).forEach((b, i) => applyBtnStyles(b, days[i] === currentDay));
            displayClasses(day);
        };
        nav.appendChild(btn);
    });

    container.appendChild(header);
    container.appendChild(nav);
    container.appendChild(listWrapper);
    
    // Initial Render
    displayClasses(currentDay);

    return container;
};

//getOD from this semeste
const ODCounter=(classidMap)=>
{
    localStorage.setItem("currentlyCountingOD",true);
    localStorage.setItem("OD",0);
    // console.log(classidMap);
    const classIdIterator=classidMap.entries();
    let current=classIdIterator.next();
    let c=0;
    while(current.value!==undefined)
    {
        // console.log(`${current.value[0]}: ${current.value[1]}`);
        callForDetailAttendance(current.value[0],current.value[1]);
        current=classIdIterator.next();
        c++;
    }
    localStorage.setItem("classesLeftToCount",c);
}
//function to get attendance detail for that particular class
const callForDetailAttendance=(classId,slotNum)=>
{
    // console.log("detail attendance called");
    const csrf=localStorage.getItem("_csrf");
    const regNum=localStorage.getItem("regNum");
    if (csrf && regNum) {
        window.postMessage({
            type: "getAttendancePerClass",
            payload: { crsf: csrf, regNum: regNum,slot: slotNum,class:classId }
        }, "*");
    }else{
        console.log("there was an error in fetching auth tokens from local stroage");
    }
}

//function to parse detail attendance page
function displayDetailedAttendance(HTMLdata)
{
    document.getElementById("core-container").innerHTML=HTMLdata;
    document.getElementById("btn").addEventListener("click",()=>
    {
        document.querySelector("a[onclick='javascript:home();']").click();   
    });
}

//function that count the od only
function countOD(rawHTML)
{
    displayOD();
    const scrapContainer=document.createElement("div");
    scrapContainer.innerHTML=rawHTML;
    const detailedAttendanceTable=scrapContainer.querySelector(".table-responsive");
    const rows=detailedAttendanceTable.querySelectorAll("tr");
    rows.forEach((row,rowCount) => {
        if(rowCount===0)return;
        const columns=row.querySelectorAll("td");
        const attendanceStatus= columns[4]?.textContent.replaceAll("\t","").replaceAll("\n","").trim();
        if(attendanceStatus==="On Duty")
        {
            appendOD(columns[3].textContent);
        }
    });

}

//functiono to add one to od
const appendOD=(timeString)=>
{

    const timeOnly=timeString.split(",")[1];
    function timeToMinutes(strTime)
    {
        const splitH_M=strTime.split(":");
        const hour=parseInt(splitH_M[0]);
        const min=parseInt(splitH_M[1]);
        return (hour*60)+min;
    }
    const start=timeToMinutes(timeOnly.split("-")[0]);
    const end=timeToMinutes(timeOnly.split("-")[1]);
    const timeClassTook=end-start;
    const sessionCount=timeClassTook/50;

    const currentOd=parseInt(localStorage.getItem("OD"));
    localStorage.setItem("OD",currentOd+sessionCount);
    displayOD();
}
//function to display the od number in page
// 1. Helper Function
const renderGaugeCard = (id, title, valueText, percentage, color) => {
    const offset = 141 - (141 * (Math.min(percentage, 100) / 100));
    
    // Create the standard card
    const card = document.createElement('div');
    card.id = id;
    

    card.className = "v-card-standard d-flex flex-column align-items-center justify-content-center text-center p-3";
    

    card.style.width = "150px";

    card.style.height = "150px"; 

    card.innerHTML = `
        <small class="text-uppercase fw-bold text-muted mb-1" style="font-size: 10px; letter-spacing: 0.5px;">${title}</small>
        <div style="position: relative; width: 100px; height: 50px; overflow: hidden;">
            <svg viewBox="0 0 100 50" style="width: 100%; height: 100%;">
                <path d="M 5,50 A 45,45 0 0,1 95,50" fill="none" stroke="var(--v-border)" stroke-width="10" />
                <path d="M 5,50 A 45,45 0 0,1 95,50" fill="none" stroke="${color}" stroke-width="10" 
                      stroke-dasharray="141" stroke-dashoffset="${offset}" 
                      style="transition: stroke-dashoffset 0.8s ease;" />
            </svg>
        </div>
        <div class="mt-2">
            <span class="fw-bold d-block" style="font-size: 1.2rem;">${Math.round(percentage)}%</span>
            <small class="text-muted">${valueText}</small>
        </div>
    `;
    return card;
};

// function to display total attendance
function displayTotalAttendance(attended, held) {
    // Check if stats container exists, if not create it
    let statsRow = document.getElementById("vitian-stats-row");
    if (!statsRow) {
        const target = document.querySelector(".col-12.col-md-6");
        statsRow = document.createElement("div");
        statsRow.id = "vitian-stats-row";
        statsRow.className = "d-flex flex-wrap gap-3 mb-3 justify-content-center justify-content-md-start";
        target.prepend(statsRow);
    }
    
    // Prevent duplicate
    if(document.getElementById("total-att-gauge")) return;

    const pct = (attended / held) * 100;
    const color = pct >= 75 ? "#198754" : "#dc3545"; // Success Green or Danger Red
    
    const gauge = renderGaugeCard("total-att-gauge", "Total Attendance", `${attended} / ${held}`, pct, color);
    statsRow.prepend(gauge);
}

//fucntion to display od
function displayOD() {
    let statsRow = document.getElementById("vitian-stats-row");
    // Ensure statsRow exists (in case OD loads before Attendance)
    if (!statsRow) {
         const target = document.querySelector(".col-12.col-md-6");
         statsRow = document.createElement("div");
         statsRow.id = "vitian-stats-row";
         statsRow.className = "d-flex flex-wrap gap-3 mb-3 justify-content-center justify-content-md-start";
         target.prepend(statsRow);
    }

    // Remove old if exists (re-render)
    const old = document.getElementById("od-gauge");
    if(old) old.remove();

    const numberOfODsTaken = parseInt(localStorage.getItem("OD")) || 0;
    const pct = (numberOfODsTaken / 40) * 100;
    
    // Using Cyan for OD
    const gauge = renderGaugeCard("od-gauge", "On Duty", `${numberOfODsTaken} / 40`, pct, "#0dcaf0");
    statsRow.appendChild(gauge);
}
//function to setup quick action
const setupQuickAction = () => {
    // 1. Create panel using the standard v-card class
    const panel = document.createElement('div');
    panel.id = 'vit-control-panel';
    
    // CHANGE HERE: Changed 'v-card' to 'v-card-standard'
    panel.className = 'v-card-standard p-0 mt-3 mb-4'; 
    
    panel.style.maxWidth = '450px'; // Match Timetable width
    
    // 2. Consistent Header
    const header = document.createElement('div');
    header.className = "d-flex justify-content-between align-items-center p-3";
    header.style.background = "var(--v-primary)";
    header.style.color = "white";
    header.style.borderRadius = "var(--v-radius) var(--v-radius) 0 0";
    
    header.innerHTML = `
        <span class="fw-bold" style="font-size: 0.95rem;">Quick Actions</span>
        <button class="btn btn-sm btn-light text-dark" style="font-size: 0.75rem;" id="cp-toggle">Hide</button>
    `;

    // 3. Body
    const body = document.createElement('div');
    body.className = "card-body p-3";
    body.innerHTML = `
      <div class="row g-2">
        ${['Refresh Data', 'TimeTable', 'ExamSchedule', 'Exam Marks', 'Academic Calendar', 'Leave Request']
          .map((text, i) => {
              const ids = ['btn-refresh', 'btn-time-table', 'btn-exam-schedule', 'btn-marks', 'btn-calendar', 'btn-leave'];
              return `<div class="col-6"><button class="btn btn-sm w-100 btn-outline-secondary" id="${ids[i]}" style="border-color: var(--v-border); color: var(--v-text-dark);">${text}</button></div>`;
          }).join('')}
      </div>
    `;

    panel.appendChild(header);
    panel.appendChild(body);

    const target = document.querySelector('.row.row-cols-1.row-cols-md-1.g-1');
    if(target) target.prepend(panel);

    // Event Listeners
    panel.querySelector('#cp-toggle').onclick = (e) => {
        body.classList.toggle('d-none');
        e.target.textContent = body.classList.contains("d-none") ? "Seek" : "Hide";
    };
    
    const clickLink = (selector) => document.querySelector(selector)?.click();

    panel.querySelector('#btn-refresh').onclick = () => location.reload();
    panel.querySelector('#btn-marks').onclick = () => clickLink("a[data-url='examinations/StudentMarkView']");
    panel.querySelector('#btn-exam-schedule').onclick = () => clickLink("a[data-url='examinations/StudExamSchedule']");
    panel.querySelector('#btn-time-table').onclick = () => clickLink("a[data-url='academics/common/StudentTimeTableChn']");
    
    // Consolidated duplicate leave button handler
    panel.querySelector('#btn-leave').onclick = () => clickLink("a[data-url='hostels/student/leave/1']");
    
    panel.querySelector('#btn-calendar').onclick = () => 
    {
        document.querySelector("a[data-url='academics/common/CalendarPreview']").click();
        function getFormattedDate()
        {
            const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
            const now=new Date();
            const monthName=months[now.getMonth()];
            const year=now.getFullYear();
            return `01-${monthName}-${year}`;
        }
        const intID=setInterval(()=>
        {
            if(document.querySelector(".box-title").textContent==="Calendar"){
                const currentSem=localStorage.getItem("SemId");
                if(!currentSem)return;
                clearInterval(intID);  
                document.getElementById("semesterSubId").value=currentSem;
                processViewCalendar(getFormattedDate());
            } 
        },100)
    };
}

//function to parse semid from rawhtml
function parseSemId(rawHTML)
{
    const dummy=document.createElement("div");
    dummy.innerHTML=rawHTML;
    const selection=dummy.querySelector("#semesterSubId");
    const output=selection.querySelectorAll("option")[1];
    localStorage.setItem("SemId",output.value);
}
//functiuont to style the cgpa card
const styleCGPACard = () => {
    const statusBody = document.getElementById('edu-status');
    if (!statusBody) return;

    const card = statusBody.closest('.card');
    if (card) {
        card.className = ''; 
        card.classList.add('v-card-standard', 'mb-4');
        card.style.overflow = 'hidden'; 
    }

    const header = card.querySelector('.card-header');
    if (header) {
        header.className = 'd-flex align-items-center p-3';
        header.style.backgroundColor = 'var(--v-primary)';
        header.style.color = 'white';
        header.style.borderBottom = '1px solid var(--v-border)';
        
        const titleSpan = header.querySelector('span');
        if (titleSpan) {
            titleSpan.className = 'fw-bold';
            titleSpan.style.fontSize = '0.95rem';
            header.style.borderTop = 'none';
        }
    }

    const listItems = statusBody.querySelectorAll('li');
    listItems.forEach((item, index) => {
        item.className = 'd-flex justify-content-between align-items-center p-3';
        item.style.borderBottom = '1px solid var(--v-border)';
        item.style.background = 'transparent';

        const label = item.querySelector('.card-title');
        if (label) {
            label.className = 'm-0 text-muted fw-bold';
            label.style.fontSize = '0.85rem';
        }

        const badge = item.querySelector('span.w-25');
        if (badge) {
            badge.classList.remove('w-25', 'fontcolor3'); 
            badge.classList.add('px-3', 'py-1', 'rounded-pill', 'fw-bold');
            
            badge.style.minWidth = '60px'; 
            badge.style.fontSize = '0.85rem';
            badge.style.color = 'var(--v-text-dark)'; 
        }

        if (index === listItems.length - 1) {
            item.style.borderBottom = 'none';
        }
    });

    statusBody.className = 'p-0'; 
};
//functino to restructure everything
const reorderLayout = (fullyBuiltTimetable = null) => {
    const findCardByText = (text) => {
        const allCards = Array.from(document.querySelectorAll('.card, .v-card-standard, .box'));
        return allCards.find(c => c.innerText && c.innerText.toLowerCase().includes(text.toLowerCase()) && !c.id.includes('grid'));
    };

    const getParentCard = (elementId) => {
        const el = document.getElementById(elementId);
        if (!el) return null;
        return el.closest('.card') || el.closest('.v-card-standard') || el.parentElement;
    };

    const allDivs = document.querySelectorAll('div.fs-5, div.fw-bold');
    allDivs.forEach(div => {
        const text = div.innerText.trim();
        if (text === 'SPOT-LIGHT' || text === 'PROCTOR Message') {
            div.style.display = 'none';
        }
    });

    const pageOutline = document.getElementById('page_outline');
    if (pageOutline) {
        pageOutline.classList.remove('vh-100', 'trim');
        pageOutline.style.height = 'auto';
        pageOutline.style.minHeight = '100vh';
        pageOutline.style.overflow = 'visible';
    }
    document.body.style.overflow = 'auto';

    const gridId = 'vtop-custom-layout';
    let grid = document.getElementById(gridId);

    if (!grid) {
        grid = document.createElement('div');
        grid.id = gridId;
        
        grid.style.cssText = `
            display: grid;
            grid-template-columns: 22fr 50fr 28fr; 
            gap: 20px;
            width: 98%; 
            margin: 0 auto;
            padding: 20px 0;
            align-items: start;
            box-sizing: border-box;
        `;

        if (window.innerWidth < 1200) {
            grid.style.display = 'flex';
            grid.style.flexDirection = 'column';
        }

        const createCol = (id) => {
            const div = document.createElement('div');
            div.id = id;
            div.style.cssText = 'display: flex; flex-direction: column; gap: 20px; min-width: 0;';
            return div;
        };

        const col1 = createCol('col-left');   
        const col2 = createCol('col-center'); 
        const col3 = createCol('col-right');  

        grid.append(col1, col2, col3);

        const pageHolder = document.getElementById('b5-pagewrapper') || document.body;
        const navbar = document.querySelector('.navbar') || document.querySelector('header');
        if (navbar && navbar.parentNode === pageHolder) {
            navbar.after(grid);
        } else {
            pageHolder.prepend(grid);
        }
    }

    const colLeft = document.getElementById('col-left');
    const colCenter = document.getElementById('col-center');
    const colRight = document.getElementById('col-right');

    const moveWidget = (widget, targetCol) => {
        if (!widget || !targetCol) return;
        if (widget.parentNode === targetCol) return;

        widget.classList.remove('col-12', 'col-md-6', 'col-lg-6', 'col-lg-4', 'mb-3', 'mb-4', 'row', 'g-1');
        
        widget.style.width = '100%';
        widget.style.maxWidth = '100%';
        widget.style.margin = '0';
        widget.style.boxShadow = '0 2px 5px rgba(0,0,0,0.05)'; 
        
        targetCol.appendChild(widget);
    };

    moveWidget(getParentCard('edu-status'), colLeft);
    moveWidget(findCardByText('Event Hub'), colLeft);
    moveWidget(getParentCard('last-five-feedbacks'), colLeft);

    moveWidget(document.getElementById('vit-control-panel'), colCenter);
    moveWidget(document.getElementById('course-data'), colCenter);

    moveWidget(document.getElementById('vitian-stats-row'), colRight);

    let timetable = fullyBuiltTimetable || document.getElementById('vitiancc_like_timetable');
    if (timetable) {
        timetable.id = 'vitiancc_like_timetable'; 
        timetable.style.maxHeight = '70vh'; 
        timetable.style.overflowY = 'auto';
        moveWidget(timetable, colRight);
    }

    const coeCard = findCardByText('COE') || findCardByText('Spot-Light');
    moveWidget(coeCard, colRight);

    moveWidget(getParentCard('proctor-message'), colRight);
};