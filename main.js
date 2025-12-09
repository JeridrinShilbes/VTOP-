localStorage.setItem("found","false");
const style = document.createElement("style");
style.textContent = `
.hover-bubble-container {
  position: relative;
  display: block;
  width: 100%;
  text-align: center;
  cursor: pointer;
  border-bottom: 1px dotted black;
}
.bubble-text {
  visibility: hidden;
  width: 160px;
  background-color: #555;
  color: #fff;
  text-align: center;
  border-radius: 6px;
  padding: 8px 0;
  position: absolute;
  z-index: 1;
  bottom: 125%;
  left: 50%;
  margin-left: -80px;
  opacity: 0;
  transition: opacity 0.3s;
}

.bubble-text::after {
  content: "";
  position: absolute;
  top: 100%;
  left: 50%;
  margin-left: -5px;
  border-width: 5px;
  border-style: solid;
  border-color: #555 transparent transparent transparent;
}

.hover-bubble-container:hover .bubble-text {
  visibility: visible;
  opacity: 1;
}
`;
document.addEventListener("keypress",()=>
{
    console.log("button pressed");
    const table=document.getElementById("timeTableStyle");
    const foundState=localStorage.getItem("found");
    if(table!=null)
    {
        if(foundState=="false")
        {
            localStorage.setItem("found","true");


            const courseDetailTable=document.querySelector("[class='form-group table-responsive col-sm-12 row']");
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
                referenceTable.set(courseCode,courseName);
            })

            const listOfClasses=table.querySelectorAll("[bgcolor='#CCFF33']");
            for(let classes of listOfClasses){
                // console.log(classes.textContent);
                const classDetails=classes.textContent.split("-");
                let slot=classDetails[0];
                let classID=classDetails[1];
                let type=(classDetails[2]=="TH")?"Theory":"lab";
                let building=classDetails[3];
                let room=classDetails[4];

                const classNameText = referenceTable.get(classID);
                classes.textContent = "";
                const wrapper = document.createElement("span");
                wrapper.classList.add("hover-bubble-container");
                wrapper.textContent=classNameText;

                const bubble = document.createElement("p");
                bubble.classList.add("bubble-text");
                bubble.textContent = `\tSlot: ${slot}\n\tCourseCode: ${classID}\n\tVenue: ${building}-${room}\n\tType: ${type}`;

                wrapper.appendChild(bubble);
                classes.appendChild(wrapper);
                document.head.appendChild(style);
            };
        }
        else return;
    }
    else localStorage.setItem("found","false");
}
);