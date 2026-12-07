## Page 1

SCHOOL OF COMPUTER SCIENCE

UNIVERSITI SAINS MALAYSIA

CKS221/CSE341: Software Architecture and Design

Semester 1, Academic Session 2026/2027

Assignment 1

Group 5

Project Title: Bijak PPDK

Case Study: Digital Learning Platform for Special Needs Children in PPDK (Pertubuhan

Pemulihan Dalam Komuniti) USM.

Lecturer Name: DR. NOR ATHIYAH ABDULLAH

| Student Name | Matric Number |
| --- | --- |
| HAMIMI SYAKIR BIN AMIR | 23303880 |
| HARITH HAIKAL BIN SHAMSUL NOOR AZANI | 23303696 |
| MUHAMMAD HARIS SUFYAN BIN MOHD SHUKRI | 23303115 |
| HARIS ZAKUWAN BIN SA-UDI | 23302870 |
| MUHAMMAD JOHAN BIN TALIB | 23304219 |

Submission Date:

Week 7 (15th November 2026)

## Page 2

CSE341 Assignment 1
Table of Contents
1.0 Introduction................................................................................................................................2
2.0 Features and Functionalities of the Proposed System................................................................2
2.1 Learning Activities...............................................................................................................2
2.2 Child User Experience and Accessibility............................................................................3
2.3 Teacher and Administration.................................................................................................3
3.0 “4+1” Architecture Diagram......................................................................................................4
3.1 Logical View........................................................................................................................4
3.2 Process View........................................................................................................................7
3.3 Development View...............................................................................................................9
3.4 Physical View.....................................................................................................................11
3.5 Use Case View...................................................................................................................12
4.0 Appendix..................................................................................................................................13
1

## Page 3

CSE341 Assignment 1
1.0 Introduction
Bijak PPDK is a web-based learning platform designed for children with special needs
including autistic learners at PPDK (Pertubuhan Pemulihan Dalam Komuniti) USM. The system
provides interactive visual and audio-based learning activities to support children’s cognitive,
communication and everyday life skills. Its core activities comprises Animal Sound Matching,
Musical Instrument Sound Matching, Daily Living Skills Training and Communication Training.
The platform also integrates a Point Reward System to encourage child engagement and
motivation. Furthermore, teachers can monitor and observe student progress, manage rewards
and generate learning reports. Overall, Bijak PPDK intended to provide an accessible, engaging
and supportive digital learning environment that can enhance the learning experience of children
with special needs.
2.0 Features and Functionalities of the Proposed System
2.1 Learning Activities

| Feature | Function |
| --- | --- |
| Sound Matching | The system shall allow the child to listen to an animal or instrument sound and choose the correct answer. A system shall allow the "Hear It Again” button to replay the audio. |
| Daily Living Routines | The system shall allow the child to tap the steps of daily tasks, such as brushing teeth, in the correct order. |
| Money and Shopping | The system shall allow the child to add items to a virtual basket and pay with coins or notes until the amount matches the total price. |
| Face-to-Emotion Matching | The system shall allow the child to match facial expressions to emotion labels. |
| Gentle Feedback | The system should show a friendly retry message and optional hints when the answer is wrong. |

Table 2.1: Learning Activities Table
2

## Page 4

CSE341 Assignment 1
2.2 Child User Experience and Accessibility

| Feature | Function |
| --- | --- |
| Voice Prompts and Text-to-Speech | The system should provide voice prompts and reads on-screen text aloud using a configurable text-to-speech service. |
| Stars and Stickers | The system shall allow the child to earn stars and stickers when an activity is completed. |
| Large Touch Targets | The system should have buttons at least 48 x 48 dp to suit children with developing fine motor skills. |
| Calm Mode | The system should use muted colors and turn off animations, flashing effects and sudden sounds for sensory-sensitive children. |
| Task Board | The system shall show the current task and the next task or reward and move forward automatically when the first task is done. |

Table 2.2: Child User Experience and Accessibility Table
2.3 Teacher and Administration

| Feature | Function |
| --- | --- |
| Analytics Dashboard | The system shall show accuracy and completion time which can be filtered by student and activity |
| Activity Assignment | The system shall allow the teachers to assign specific activities to individual students. |
| Student Notes | The system shall allow the teacher to write timestamped notes on student profiles. |
| Report Export | The system should allow the teacher to export progress report as PDF files and raw data as CSV files. |
| Role-Based Access | The system shall allow admin manages the whole system and users. The teacher manages students, assignments, notes and reports. Children can only access assigned activities and rewards. |

Table 2.3: Teacher and Administration Table
3

## Page 5

CSE341 Assignment 1

3.0 “4+1” Architecture Diagram

3.1 Logical View

Figure 1 : Logical View (UML Class Diagram)

```mermaid
classDiagram
    class User {
        +userId: String
        +name: String
    }
    class Child
    class Teacher
    class Admin
    User <|-- Child
    User <|-- Teacher
    User <|-- Admin

    class OfflineSyncService {
        +saveLocally()
        +synchronise()
    }
    class LearningActivity {
        +activityId: String
        +title: String
        +activityType: String
    }
    class ActivityPlugin {
        +launch()
        +evaluate()
    }
    class LearningPreferences {
        +audioInstructions: Boolean
        +textToSpeech: Boolean
        +calmMode: Boolean
    }
    class StudentProfile {
        +profileId: String
    }
    class TeacherNote {
        +content: String
        +createdAt: DateTime
    }
    class VisualSchedule {
        +scheduleId: String
        +showFirstThen()
    }
    class ActivityAssignment {
        +assignmentId: String
        +difficultyLevel: String
        +scheduleOrder: Integer
    }
    class ProgressRecord {
        +recordId: String
        +attemptedAt: DateTime
        +completionStatus: String
        +score: Number
    }
    class TeacherDashboard {
        +viewProgress()
        +manageRewards()
        +exportReport()
    }
    class ProgressReport {
        +reportId: String
        +format: String
    }
    class AuthenticationService {
        +login()
        +checkPermission()
        +manageRoleAccess()
    }
    class AuditLog {
        +action: String
        +timestamp: DateTime
    }
    class Reward {
        +rewardId: String
        +rewardType: String
        +pointValue: Integer
    }
    class RewardAward {
        +awardId: String
        +pointsEarned: Integer
        +awardedAt: DateTime
    }

    AuthenticationService ..> User : authenticates
    Admin --> AuthenticationService : administers access
    AuthenticationService --> AuditLog : records events
    TeacherDashboard --> AuditLog : records actions

    Child "1" --> "1" StudentProfile : owns
    Child "1" --> "1" VisualSchedule : has
    Child --> LearningPreferences : has / receives
    Child --> OfflineSyncService : uses

    Teacher "1" --> "0..*" TeacherNote : writes
    Teacher "1" --> "0..*" ActivityAssignment : creates
    Teacher "1" --> "0..*" ProgressRecord : views
    Teacher --> TeacherDashboard : uses

    StudentProfile "1" --> "0..*" TeacherNote : contains
    StudentProfile "1" --> "0..*" ProgressRecord : obtains
    VisualSchedule "1" --> "0..*" ActivityAssignment : orders
    ActivityAssignment "0..*" --> "1" LearningActivity : assigned through
    ActivityAssignment "1" --> "0..*" ProgressRecord : produces

    LearningActivity "1" --> "0..*" ActivityPlugin : uses
    ActivityPlugin --> "1" LearningPreferences : respects
    LearningActivity --> "0..*" ProgressRecord : measured by

    OfflineSyncService --> LearningActivity : caches content
    OfflineSyncService --> ProgressRecord : syncs outcomes

    TeacherDashboard "1" --> "0..*" ProgressReport : generates
    TeacherDashboard --> ProgressRecord : monitors
    TeacherDashboard --> Reward : manage
    ProgressReport "1" --> "0..*" ProgressRecord : summarises

    ProgressRecord "0..1" --> "0..*" RewardAward : may justify
    Reward "1" --> "0..*" RewardAward : awarded through
```

4

## Page 6

CSE341 Assignment 1

| Main logical module | Representing classes | Responsibility |
| --- | --- | --- |
| User Authentication & Role Management | User, Child, Teacher, Admin, AuthenticationService, AuditLog | Manages user identities, login authentication and role-based access for children, teachers and administrators. Records significant system actions for auditing purposes. |
| Student Profile Management | StudentProfile, TeacherNote | Maintains individual child profiles and allows teachers to create and manage notes about each child's learning needs and development. |
| Learning Activity Management | Learning Activity, Activity Plugin | Manages interactive learning activities, including animal and musical instrument sound matching, daily-living skills, communication training, shopping or numeracy, emotion matching, colour and shape sorting. Supports adding new activities through a plug-in structure. |
| Activity Assignment & Personalisation | ActivityAssignment, ViewSchedule | Allows teachers to assign activities to individual children, configure difficulty levels and organise activities into visual learning schedules, such as first–then sequences. |
| Accessibility & Learning Preferences | LearningPreferences | Maintains individual accessibility settings, including audio instructions, text-to-speech and calm mode. Supports a child-friendly interface using large buttons and reduced visual distractions. |
| Progress Tracking | ProgressRecord, OfflineSyncServices | Records children's activity attempts, scores, completion status and learning progress over time. Supports saving progress locally during offline use and synchronising records when internet connectivity becomes available. |
| Rewards & Achievements | Reward, RewardAward | Manages the point reward system and achievement types, including stars, stickers and badges. Records points and rewards earned by children through learning activities. |
| Teacher Dashboard & Reporting | TeacherDashboard, ProgressReport | Allows teachers to monitor individual learning progress, review activity performance, manage rewards and generate reports in PDF or CSV format. |

Table 3.1: Main Module Description
5

## Page 7

CSE341 Assignment 1
The Logical View of Bijak PPDK describes the main modules of the proposed system and the
relationships between their classes. The system is organised into eight logical modules, as shown
in Table 3.1 , with each module responsible for a specific part of the learning platform. matching,
daily-living skills and communication training. Activity Assignment & Personalisation allows
teachers to assign exercises and adjust difficulty levels based on individual learning needs.
The Accessibility & Learning Preferences module supports audio instructions, text-to-speech and
calm-mode settings. Progress Tracking records children's learning outcomes and supports offline
synchronisation. Rewards & Achievements manages earned points, stars, stickers and badges to
encourage participation. Finally, Teacher Dashboard & Reporting allows teachers to monitor
progress, manage rewards and generate learning reports.
6

## Page 8

CSE341 Assignment 1

3.2 Process View

Figure 2: Process View(Flowchart Diagram)

> Legend: Frontend | Data handling | Activity / Condition | Backend

```mermaid
flowchart TD
    Start((Start / Initial Node)) --> TS_SignIn

    subgraph TeacherSetup["Teacher Setup"]
        TS_SignIn["[Frontend] Teacher sign in: Teacher Dashboard"] --> TS_Auth["[Backend] Authentication Service: Verifies the teacher"]
        TS_Auth --> TS_Set["[Activity / Condition] Teacher set activity: Select child, activity, difficulty, and visual order"]
        TS_Set --> TS_Assign["[Backend] Activity Assignment: Store the assigned activity"]
    end

    TS_Assign --> CS_Open

    subgraph ChildSession["Child Learning Session"]
        CS_Open["[Frontend] Child open website: Sign in"] --> CS_Auth["[Backend] Authentication Service: Verifies the identity"]
        CS_Auth --> CS_Retrieve["[Backend] Retrieved assigned activity: Assignment provide activity and difficulty"]
        CS_Retrieve --> CS_Pref["[Data handling] Apply learning preference: visual, large button, audio instruction, text speech and calm mode"]
    end

    CS_Pref --> AC_Activity

    subgraph ActivityLoop["Activity Completion and Retry"]
        AC_Activity["[Activity / Condition] Learning Activity: animal/instrument sound, daily routine, numeracy, emotion, sorting or picture to word matching"] --> AC_Interact["[Frontend] Child interact: select an answer by tapping or sliding."]
        AC_Interact --> AC_Check{"Correct Answer?"}
        AC_Check -->|No| AC_Retry["[Data handling] Gentle retry: Offer another attempt avoid using harsh word 'wrong' offer guide like make answer button a bit bigger"]
        AC_Retry --> AC_Interact
    end

    AC_Check -->|Yes| SR_Track

    subgraph SaveFeedback["Save Result and Teacher Feedback"]
        SR_Track["[Backend] Progress Tracking: create progress record with completion status and learning outcome"] --> SR_Reward["[Activity / Condition] Reward & Achievement: Award point, sticker, stars or badge"]
        SR_Reward --> SR_Net{"Internet Available?"}
        SR_Net -->|Yes| SR_DB["[Data handling] Database: Store progress record into reward award"]
        SR_Net -->|No| SR_Offline["[Frontend] Offline Storage: Save record locally in device"]
        SR_Offline --> SR_Sync["[Backend] Offline Sync: Send saved record when connection return"]
        SR_Sync --> SR_DB
        SR_DB --> SR_Dash["[Frontend] Teacher Dashboard: teacher can look progress and can view or export to PDF or CSV"]
    end

    SR_Dash --> EndNode((Stop / End Node))
```

7

## Page 9

CSE341 Assignment 1
Figure 2 shows the interaction between the components of the project Bijak PPDK when a
teacher is assigned an activity and the child completes it to receive a reward. Firstly the teacher
opens and logs in the system then the Authentication service verifies the teacher. After that
teacher selects a child and chooses what activity they should give, set difficulty level and arrange
activity in visual schedule. The Activity assignment module stores the assignment.
When the child opens the website, the Authentication service also verifies the child profile. After
that the system retrieves the assignment and difficulty of the child. It also loads what the
preference that child wants which include audio instructions, text-to-speech and calm mode.
Then the system displays the visual schedule and accessible interface before the Learning
activity starts which it loads selected exercise. For example, the activities they learn include
animal and musical instrument sound matching, daily living routines, numeracy, emotion
matching, sorting or picture to word matching.
During the activity, the child will interact with exercise whether selecting an answer or slide the
answer to the picture. An incorrect system will provide a gentle retry option and give the child to
try again with new guide additions like the correct answer option got bigger or giving hints to
them. Once activity completes progress tracking creates a progress record which contains the
activity status and what the child learns. Therefore, the children will receive rewards,
achievement, badge, stars or stickers.
Finally, system check connection. When connection is available the progress record and reward
award are stored in the database. However, if online the activity results are saved locally in
device and offline sync service then sends the saved records once the connection returns. Then,
the teacher dashboard displays the updated progress for every child and activity the teacher
assigns to them. Hence, it will allow teacher to view it or export it using PDF or CSV format
8

## Page 10

CSE341 Assignment 1

3.3 Development View

Figure 3 : Development View (Package Diagram)

```mermaid
flowchart TB
    subgraph Frontend["Frontend"]
        pages["pages"] -.->|"<<import>>"| activities["activities"]
        activities -.->|"<<import>>"| ui_components["ui_components"]
    end

    subgraph BackendServices["Backend Services"]
        authentication["authentication"]
        api["api"]
        services["services"]
        reports["reports"]
        offline_sync["offline_sync"]

        api -.-> authentication
        api -.-> services
        reports -.-> services
        api -.-> offline_sync
    end

    subgraph Database["Database"]
        repository["repository"]
        models["models"]
        migrations["migrations"]

        repository -.-> models
        migrations -.-> models
    end

    Frontend -.->|"<<access>>"| BackendServices
    BackendServices -.->|"<<access>>"| Database
```

9

## Page 11

CSE341 Assignment 1
Figure 3 shows the Development View as a UML package diagram. The application is organised
into three layered packages, Frontend, Backend Services and Database so that each layer can be
developed, tested and changed independently. Dashed arrows show dependencies and each arrow
points to the package being used.
Frontend : this package runs on the child’s tablet and the teacher’s device. pages contains the
child and teacher screens. activities contains the learning exercises, which is a separate package
so that a new exercise can be added without changing existing code. ui_components contains
reusable interface elements such as large buttons, audio playback and reward animations so that
every exercise has consistent interface components which keeps the interface predictable for
children with special needs. pages imports activities and activities imports ui_components.
Backend Services : this package handles the application logic. authentication manages login
and role-based access for children, teachers and administrators. api exposes the routes and
controllers that the frontend calls and it uses the authentication to verify every request. services
contains the core logic such as recording progress and awarding points. reports builds teacher
reports from the data that services produce. offline_sync receives activity records that were saved
on the tablet while the network was down.
Database : this package handles the persistent storage. models defines the stored entities like
users, activity, progress and reward. repository provides functions that save and retrieve those
entities, so no other package writes database queries directly. migrations contains the scripts that
create and update the database structure and the seed data. migrations package allows team
members to rebuild the same database structure from scripts.
Layer Dependencies : the Frontend access the Backend Services through its API and the
Backend Services access the Database. Dependencies flow in one direction only and no package
depends on a layer above it.
10

## Page 12

CSE341 Assignment 1

3.4 Physical View

Figure 4 : Physical View (Deployment Diagram)

```mermaid
flowchart LR
    subgraph ClientTier["Client Devices"]
        subgraph ChildTablet["<<device>> Child Tablet"]
            subgraph ChildBrowser["<<executionEnvironment>> Web Browser"]
                LearningUI["<<artifact>> Learning Web UI"]
            end
        end
        subgraph TeacherLaptop["<<device>> Teacher Laptop"]
            subgraph TeacherBrowser["<<executionEnvironment>> Web Browser"]
                TeacherUI["<<artifact>> Teacher Dashboard Web UI"]
            end
        end
    end

    subgraph AppServer["<<device>> Web / Application Server"]
        subgraph Runtime["<<executionEnvironment>> Web Server + Backend Runtime"]
            FrontendFiles["<<artifact>> Frontend Files (HTML/CSS/JS)"]
            BackendApp["<<artifact>> Backend Application (API . Auth . Reports . Offline Sync)"]
            BackendComp["<<component>> Backend Services"]
            BackendApp -.->|"<<manifest>>"| BackendComp
        end
    end

    subgraph DBServer["<<device>> Database Server"]
        subgraph RDBMS["<<executionEnvironment>> Relational DBMS"]
            DBArtifact["<<artifact>> Bijak PPDK Database (Schema + stored records)"]
        end
    end

    ChildTablet <-->|"<<HTTPS>> Wi-Fi / Internet"| AppServer
    TeacherLaptop <-->|"<<HTTPS>> Wi-Fi / Internet"| AppServer
    AppServer <-->|"<<TCP/IP>> SQL connection"| DBServer
```

Figure 4 demonstrates the physical view of Bijak PPDK using a three-tier architecture

comprising the client, application server and database server. The client layer includes tablets

used by children to participate in learning activities and laptops or smartboards used by the

teachers to observe student progress. Both devices access the system through a web browser. The

web/application server hosts the frontend application and backend services which is

authentication, learning activity management, progress tracking, rewards, reporting and offline

synchronization. Furthermore, the database server stores user information, learning activities,

progress records and rewards.

Communication between client devices and the application server uses  HTTPS, while

the application server communicates with the database through a TCP/IP database connection.

The system also supports local storage to temporarily manage and save activity results during

network interruptions and synchronise them when network connectivity is restored. Last but not

least, this architecture separates the user interface, application logic and data storage to improve

maintainability, security and reliability.

11

## Page 13

CSE341 Assignment 1

3.5 Use Case View

Figure 5: Use Case View (Use Case Diagram)

```mermaid
flowchart LR
    Child(("Child"))
    Admin(("Admin"))
    Teacher(("Teacher"))

    subgraph System["Bijak PPDK Use Case Diagram"]
        UC_Schedule(["View Visual Schedule (First This, Then That)"])
        UC_Pref(["Set Learning Preferences"])
        UC_Rewards(["Earn & View Rewards (Stars, Stickers, Badges)"])
        UC_Activity(["Perform Learning Activity"])
        UC_Assign(["Assign Activities & Set Difficulty Levels"])
        UC_Notes(["Add Teacher Notes"])
        UC_ManageRewards(["Manage Student Rewards"])
        UC_ViewProgress(["View Child Progress"])
        UC_Export(["Export Progress Report (PDF / CSV)"])
        UC_Login(["Log In / Authenticate"])
        UC_RBAC(["Manage Role-Based Access"])
        UC_Audit(["View System Audit Logs"])

        UC_Export -.->|"<<extend>>"| UC_ViewProgress
    end

    Child --- UC_Schedule
    Child --- UC_Pref
    Child --- UC_Rewards
    Child --- UC_Activity
    Child --- UC_Login

    Teacher --- UC_Assign
    Teacher --- UC_Notes
    Teacher --- UC_ManageRewards
    Teacher --- UC_ViewProgress
    Teacher --- UC_Export
    Teacher --- UC_Login

    Admin --- UC_Login
    Admin --- UC_RBAC
    Admin --- UC_Audit
```

Figure 5 shows the Child actor represents the student who uses the system for daily

learning. After logging into the application, the child can check their visual schedule to see the

order of their tasks and adjust their personal learning preferences to suit their needs. During

learning activity, the child interacts with the system to perform activities and can earn or view

rewards such as stars, stickers, and badges to stay motivated.

12

## Page 14

CSE341 Assignment 1
The Teacher actor represents the educator who guides, customizes, and monitors each
student's learning journey. Once logged in, the teacher can assign suitable learning activities, set
appropriate difficulty levels, and manage student rewards. They can also write teacher notes and
track each child's progress, with an optional feature to export the progress reports into PDF or
CSV files for documentation.
The Admin actor represents the system administrator responsible for maintaining security
and proper access control across the platform. After authenticating into the system, the admin
manages role-based access to ensure that children, teachers, and administrators only see and use
the features meant for their roles. Additionally, the admin can view system audit logs to monitor
overall system activity and ensure accountability.
4.0 Appendix
4 + 1 Architectural View
CSE341 All View
13