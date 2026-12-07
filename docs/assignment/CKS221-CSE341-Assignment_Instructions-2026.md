## Page 1

Semester 1, Academic Session 2026/2027

CKS221/CSE341: Software Architecture and Design

Assignment 1 and Assignment 2 Instructions

I. Overview

Form a group that consists of FIVE (5) members, select ONE (1) leader, and post your group

information on the link provided in e-learn.

Case Study: Digital Learning Platform for Special Needs Children in PPDK (Pertubuhan

Pemulihan Dalam Komuniti) USM.

You are building a web/tablet learning application for children with special needs (including

autistic learners) at PPDK center. The system helps kids complete interactive visual/audio

learning activities (e.g. basic literacy, numeracy, cognitive, communication, basic living or social

skills) on tablets or smartboards, while allowing teachers to track student progress, rewards and

view reports.

II. Assignment 1 : System Architecture Report (10%)

1. As a team, design the overall structure of the PPDK application. You will use the 4+1 View

Model to explain how your system is organized from different angles: Logical View, Process View,

Development View, Physical View and Use Case (+1 View).

i) Logical View (What are the parts?): Draw a diagram showing the main modules of your

system (e.g., User Login, Learning Activity, Progress Tracker, Teacher Dashboard). Explain

what each module does.

ii) Process View (How do parts interact?): Draw a sequence/activity diagram/any

suitable diagram showing how components interact to each other during a key feature

(e.g., What happens step-by-step when a child completes an activity and points are

awarded?).

iii) Development View (How is the code organized?): Show your folder/package

structure (e.g., separating Frontend, Backend Services, and Database models).

iv) Physical View (Where does it run?): Show a simple setup of where your software lives

→→(e.g., User Tablet/Smartboard  Web Server  Database) using suitable diagram.

v) Use case: Actors and system use cases.

2. The deliverable of Assignment 1 is the System Architecture Report (Maximum 8 pages)

including the 4+1 architecture diagrams, rationale of the architectural decisions and covers the

functionality/features of your proposed system.

3. Group leader must submit Assignment 1 by week 7 via e-learn. Assignment 1 contributes 10%

of your coursework grade.

## Page 2

III. Assignment 2 : Quality-Driven Software Prototype (20%)
1. Build and implement a working prototype based on the architecture you develop from
Assignment 1 and demonstrate how the architecture decisions contribute to system quality.
Examples of quality attributes including usability, accessibility, performance, security, reliability,
maintainability, modifiability etc. However, do not simply claim that an attribute is achieved. You
must demonstrate it through implementation and evidence.
Example: Security (quality attribute) → Authentication/Authorisation component → Role-
based access control among kids/teacher → Improved security.
2. Your prototype must demonstrate at least FOUR (4) Quality Attributes. Example of quality
attributes (but not limited to):
i) Usability / Accessibility: Create an interface specifically tailored for special needs kids
(e.g., large buttons, clear audio feedback, minimal clutter, easy touch navigation).
ii) Modularity / Extensibility: Structure your code cleanly so a developer can easily add
a new learning exercise module without changing or breaking the existing code.
iii) Basic Fault Tolerance / Offline Resilience: Ensure the app handles network loss (e.g.,
if the Wi-Fi drops, the app doesn't crash and saves student activity locally until
reconnected).
iv) Performance: Ensure instant visual and sound feedback (<100ms) when a child
interacts with the screen, so they stay engaged.
2. The deliverables of assignment 2 are the working source code (e.g. GitHub) and system
demonstration. You must provide the GitHub credentials for submission of Assignment 2. Submit
a 1-2 pages information including your group details, contributions of each group members in
these assignments, GitHub link and credentials (username, password) and system
demonstration link/video by week 13 via e-learn. Assignment 2 contributes 20% of your
coursework grade.
Important:
Your assignments must be your own group work. You will be assigned 0 marks for this entire
assignment, if any of your group projects bears a close resemblance to another group’s
submission, or to something previously published on the Internet or elsewhere.
Any questions regarding these assignments, please email me at athiyah@usm.my or
nursakirah.arm@usm.my (for UOW only).
Thank you.