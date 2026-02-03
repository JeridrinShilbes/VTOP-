//the map that stores all the slot names to the classnumbers
const classDetailMap=new Map();
localStorage.setItem("currentlyCountingOD",false);
localStorage.setItem("classesLeftToCount",0);
localStorage.setItem("OD",0);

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
    // console.log(`called with ${csrf} and ${regNum}`);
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
        // console.log(records);
        const homeExclusiveElement=document.getElementById("course-data");
        if(homeExclusiveElement==null || homeExclusiveElement.classList.contains("refurbished"))return;
        
        // console.log("currently in HomePage");
        homeExclusiveElement.classList.add("refurbished");
        setupQuickAction();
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
    finishedTable.classList.add("table","table-sm","table-hover","table-borderless");
    finishedTable.innerHTML=`
    <thead>
        <tr Style="background-color: #958383ff; color: #fff;">											
            <th style="vertical-align: middle; text-align: center; border-right: 1px solid #b2b2b2; padding: 5px;">Course</th>												
            <th style="vertical-align: middle; text-align: center; border-right: 1px solid #b2b2b2; padding: 5px;">Attended Classes</th>												
            <th style="vertical-align: middle; text-align: center; border-right: 1px solid #b2b2b2; padding: 5px;">Total Classes</th>
            <th style="vertical-align: middle; text-align: center; border-right: 1px solid #b2b2b2; padding: 5px;">Attendance Percentage</th>
            <th style="vertical-align: middle; text-align: center; border-right: 1px solid #b2b2b2; padding: 5px;">Status</th>
            <th style="vertical-align: middle; text-align: center; border-right: 1px solid #b2b2b2; padding: 5px;">Detail View</th>
        </tr>
    </thead>`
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
            column.setAttribute("style","vertical-align: middle; border: 1px solid #b2b2b2; padding: 5px;");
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
    target.insertBefore(fullyBuiltTimeTable,target.children[1]);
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
    addCustomStyles();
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
//function to add the ai generated styles
function addCustomStyles()
{
    if(document.getElementById("vtopPlusStyle")!==null)return;
    const vitianccStyle = `
        .timetable-container { height: 500px; display: flex; flex-direction: column; }
        .timetable-scroll { flex: 1; overflow-y: auto; padding-right: 4px; }
        .btn-day { width:55px; height:55px; border-radius:50%; border:none; background-color:#f1f3f5; color:#6c757d; font-weight:bold; display:flex; align-items:center; justify-content:center; font-size:0.8rem; cursor:pointer; }
        .btn-check:checked + .btn-day { background-color:#5d7291; color:white; }
        .class-card { border:1px solid #e9ecef; border-radius:15px; margin-bottom:12px; background:#fcfdfe; transition:box-shadow 0.2s ease; }
        .class-card.open { box-shadow:0 4px 12px rgba(0,0,0,0.08); }
        .card-main { padding:15px; display:flex; justify-content:space-between; align-items:center; cursor:pointer; }
        .details-pane { display:grid; grid-template-rows:0fr; transition:grid-template-rows 0.3s ease; background:#fdfdfd; border-top:1px solid #eee; }
        .details-pane > .inner-details-pane { overflow:hidden; padding:10px 15px; font-size:0.85rem; }
        .details-pane.open { grid-template-rows:1fr; }
        .arrow-icon { transition:transform 0.3s ease; }
        .class-card.open .arrow-icon { transform:rotate(180deg); }
        .sync-footer { background-color:#2c3e50; color:white; border-radius:10px; padding:8px; font-size:0.9rem; text-align:center; }
    `;
    const timeTableStyle=document.createElement("style");
    timeTableStyle.id='vtopPlusStyle';
    timeTableStyle.innerHTML=vitianccStyle;
    document.head.appendChild(timeTableStyle);
}


function createTimeTableLikeApp(timeTableObj)
{
    const container=document.createElement("div");
    container.id="vitiancc_like_timetable";
    container.className="p-3 bg-white rounded-4 shadow-sm border";
    container.style.maxWidth='450px';
    container.style.fontFamily="Inter, system-ui, sans-serif";
    const today=new Date();
    let currentDay;
    switch(today.getDay())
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
    const displayClasses=(day)=>
    {
        const dayData=timeTableObj[day] || [];
        const listWrapper=container.querySelector("#timetable-of-the-day");
        listWrapper.innerHTML="";

        dayData.forEach((classData) => {
            const card = document.createElement("div");
            card.className = "timetable-card border rounded-4 mb-3";

            card.innerHTML = `
                <div class="d-flex align-items-center p-3 main-row">
                    <div class="rounded-circle d-flex align-items-center justify-content-center me-3"
                        style="width: 50px; height: 50px; background: #f1f3f7; flex-shrink: 0;">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#5d7290" stroke-width="2">
                            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                        </svg>
                    </div>
                    <div class="flex-grow-1">
                        <div class="fw-bold text-dark" style="font-size: 15px;">
                            ${classData.name}
                        </div>
                        <div class="text-muted small mt-1">
                            ${classData.start} - ${classData.end}
                        </div>
                    </div>
                    <div class="arrow-icon ms-2">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2d4367" stroke-width="2.5">
                            <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                    </div>
                </div>

                <div class="details-pane">
                    <div class="inner-details-pane">
                        <div class="px-3 pb-3 pt-2 small text-secondary border-top"
                            style="border-style: dashed !important; border-top-color: #dee2e6 !important;">
                            <div class="mb-2">
                                <span class="text-uppercase fw-bold text-muted" style="font-size: 10px;">Faculty</span><br>
                                <span class="text-dark">${classData.facultyName}</span>
                            </div>
                            <div class="mb-2">
                                <span class="text-uppercase fw-bold text-muted" style="font-size: 10px;">Venue</span><br>
                                <span class="text-dark">${classData.venue}</span>
                            </div>
                            <div class="d-flex justify-content-between">
                                <div>
                                    <span class="text-uppercase fw-bold text-muted" style="font-size: 10px;">Slot</span><br>
                                    <span class="text-dark">${classData.slot}</span>
                                </div>
                                <div class="text-end">
                                    <span class="text-uppercase fw-bold text-muted" style="font-size: 10px;">Code</span><br>
                                    <span class="text-dark">${classData.courseCode}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            const header = card.querySelector(".main-row");
            const pane = card.querySelector(".details-pane");

            header.addEventListener("click", () => {
                card.classList.toggle("open");
                pane.classList.toggle("open");

                card.style.boxShadow = card.classList.contains("open")
                    ? "0 4px 12px rgba(0,0,0,0.08)"
                    : "none";
            });

            listWrapper.appendChild(card);
        });
    };
    const header=document.createElement("div");
    header.innerHTML=`<h5 class="text-center fw-bold mb-3">Time Table</h5>`;
    const nav=document.createElement("div");
    nav.className="d-flex justify-content-between mb-4";
    const days=["MON","TUE","WED","THU","FRI"];
    days.forEach((day,daynumber)=>
    {
        const butt=document.createElement("div");
        butt.innerText=day;
        butt.className='day-tab d-flex align-items-center justify-content-center rounded-pill';
        butt.style.cssText=`width:55px; height:65px; cursor:pointer; font-size:13px; font-weight:600; transition: 0.3s;`;
        butt.style.backgroundColor="#f0f2f5";
        const applyBtnStyles=(btn,isActive)=>
        {
            btn.style.backgroundColor=(isActive)?"#98a6b9":"#f0f2f5";
            btn.style.color=isActive?"#1a2b48":"#8c98a9";
            btn.style.boxShadow=isActive?"0 4px 8px rgba(0,0,0,0.1)":"none";
        }
        applyBtnStyles(butt,day===currentDay);
        butt.addEventListener("click",()=>{
            currentDay=day;
            nav.querySelectorAll(".day-tab").forEach((btn,i)=>
            {
                applyBtnStyles(btn,days[i]===currentDay);
            });
            displayClasses(currentDay);
        });
        nav.appendChild(butt);
    });
    const listWrapper=document.createElement("div");
    listWrapper.class="timetable-scroll";
    listWrapper.id="timetable-of-the-day";
    container.append(header);
    container.appendChild(nav);
    container.appendChild(listWrapper);
    displayClasses(currentDay);
    return container;
}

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
function displayOD()
{

    const numberOfODsTaken=parseInt(localStorage.getItem("OD"));
    const target=document.querySelector(".d-flex.flex-wrap.gap-3.mb-3");
    const percentage = (numberOfODsTaken / 40) * 100;
    const offset = 141 - (141 * (percentage / 100));

    const container = document.getElementById('gghhkkll')|| document.createElement("div");
    if(document.getElementById('gghhkkll')===null){
        container.className = "card d-flex flex-column align-items-center justify-content-center shadow-sm text-center";
        container.style.width = "150px";
        container.style.height = "150px";
        container.id="gghhkkll";
    }

    container.innerHTML = `
        <small class="text-uppercase fw-bold text-muted mb-1" style="font-size: 10px; letter-spacing: 0.5px;">On Duty</small>
        <div style="position: relative; width: 100px; height: 50px; overflow: hidden;">
            <svg viewBox="0 0 100 50" style="width: 100%; height: 100%;">
                <path d="M 5,50 A 45,45 0 0,1 95,50" 
                      fill="none" stroke="#e9ecef" stroke-width="10" />
                <path d="M 5,50 A 45,45 0 0,1 95,50" 
                      fill="none" stroke="#198754" stroke-width="10" 
                      stroke-dasharray="141" 
                      stroke-dashoffset="${offset}" 
                      style="transition: stroke-dashoffset 0.5s ease;" />
            </svg>
        </div>
        <div class="mt-2">
            <span class="fw-bold d-block" style="font-size: 1.2rem;">${numberOfODsTaken} / 40</span>
            <small class="text-muted">${Math.round(percentage)}%</small>
        </div>
    `;
    target.insertBefore(container,target.children[0]);
    

}

//function to display total attendance
function displayTotalAttendance(attended,held)
{
    if(document.getElementById("jeridrinisgreat")!==null)return;
    const target=document.querySelector(".col-12.col-md-6");
    const largerContainer=document.createElement("div");
    largerContainer.className="d-flex flex-wrap gap-3 mb-3";
    target.insertBefore(largerContainer,target.children[0]);
    const percentage = (attended / held) * 100;
    const offset = 141 - (141 * (percentage / 100));

    const container = document.createElement('div');
    container.className = "card d-flex flex-column align-items-center justify-content-center shadow-sm text-center";
    container.style.width = "150px";
    container.style.height = "150px";
    container.id="jeridrinisgreat";

    container.innerHTML = `
        <small class="text-uppercase fw-bold text-muted mb-1" style="font-size: 10px; letter-spacing: 0.5px;">Total Attendance</small>
        <div style="position: relative; width: 100px; height: 50px; overflow: hidden;">
            <svg viewBox="0 0 100 50" style="width: 100%; height: 100%;">
                <path d="M 5,50 A 45,45 0 0,1 95,50" 
                      fill="none" stroke="#e9ecef" stroke-width="10" />
                <path d="M 5,50 A 45,45 0 0,1 95,50" 
                      fill="none" stroke="#198754" stroke-width="10" 
                      stroke-dasharray="141" 
                      stroke-dashoffset="${offset}" 
                      style="transition: stroke-dashoffset 0.5s ease;" />
            </svg>
        </div>
        <div class="mt-2">
            <span class="fw-bold d-block" style="font-size: 1.2rem;">${Math.round(percentage)}%</span>
            <small class="text-muted">${attended} / ${held}</small>
        </div>
    `;
    largerContainer.append(container);
}

//function to setup quick action
const setupQuickAction=()=>
{
    const style = document.createElement('style');
  style.innerHTML = `
    #vit-control-panel {
      max-width: 420px;
      border-radius: 6px;
      border: 1px solid #dbe3ec;
      font-family: system-ui, -apple-system, BlinkMacSystemFont;
    }

    #vit-control-panel .card-header {
      background: linear-gradient(90deg, #1e5aa8, #2f7edb);
      color: white;
      font-size: 0.95rem;
      border-radius: 6px 6px 0 0;
    }

    #vit-control-panel .btn {
      font-size: 0.85rem;
    }
  `;
  document.head.appendChild(style);
  const panel = document.createElement('div');
  panel.id = 'vit-control-panel';
  panel.className = 'card shadow-sm mt-3';
  panel.innerHTML = `
    <div class="card-header d-flex justify-content-between align-items-center">
      <span class="fw-semibold">Quick Actions</span>
      <button class="btn btn-sm btn-light" id="cp-toggle">Hide</button>
    </div>

    <div class="card-body">
      <div class="row g-2">
        <div class="col-6">
          <button class="btn btn-outline-danger w-100" id="btn-refresh">
            Refresh Data
          </button>
        </div>
        <div class="col-6">
          <button class="btn btn-outline-primary w-100" id="btn-attendance">
            Attendance
          </button>
        </div>
        <div class="col-6">
          <button class="btn btn-outline-primary w-100" id="btn-exam-schedule">
            ExamSchedule
          </button>
        </div>
        <div class="col-6">
          <button class="btn btn-outline-primary w-100" id="btn-marks">
            Exam Marks
          </button>
        </div>
        <div class="col-6">
          <button class="btn btn-outline-primary w-100" id="btn-calendar">
            Academic Calendar
          </button>
        </div>
        <div class="col-6">
          <button class="btn btn-outline-primary w-100" id="btn-leave">
            Leave Request
          </button>
        </div>
      </div>
    </div>
  `;

  const target =
    document.querySelector('.row.row-cols-1.row-cols-md-1.g-1');
  target.prepend(panel);
  document.getElementById('cp-toggle').onclick = (e) => {
    const body = panel.querySelector('.card-body');
    body.classList.toggle('d-none');
    e.target.textContent=body.classList.contains("d-none")?"Seek":"Hide";
  };
  document.getElementById('btn-refresh').onclick = () => {
    location.reload();
  };
  document.getElementById('btn-marks').onclick = () => {
    document.querySelector("a[data-url='examinations/StudentMarkView']").click();
  };
  document.getElementById('btn-exam-schedule').onclick = () => {
    document.querySelector("a[data-url='examinations/StudExamSchedule']").click();
  };
  document.getElementById('btn-attendance').onclick = () => {
    document.querySelector("a[data-url='academics/common/StudentAttendance']").click();
  };
  document.getElementById('btn-calendar').onclick = () => {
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
  document.getElementById('btn-leave').onclick = () => {
    document.querySelector("a[data-url='hostels/student/leave/1']").click();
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