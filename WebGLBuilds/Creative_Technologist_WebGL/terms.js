const groups = {
'Architecture & Unity':`Modular architecture|Independent reusable software components
Event-driven architecture|Systems communicate by emitting and responding to events
ScriptableObject|Unity asset storing reusable data outside scene objects
Data-driven design|Configurable data controls application behavior
Event manager|Coordinates event dispatch and subscriptions
Event invocation|Triggers an event and its listeners
Boolean|True or false value
State management|Tracking and controlling application state
Finite state machine|Defined states and transitions between them
Conditional progression|Advancing only when conditions are satisfied
Separation of concerns|Keeping distinct responsibilities separate
Loose coupling|Minimizing dependencies between components
Single responsibility principle|One primary reason for a component to change
Serialization|Converting data into a storable or transferable format
SerializeField|Unity attribute enabling serialization of eligible private fields
Refactoring|Improving code structure without changing intended behavior
Technical debt|Future maintenance costs from expedient decisions
DRY|Avoid duplicating logic
ES modules|JavaScript modules using import and export`,
'WebGL & XR':`Three.js|JavaScript library for 3D graphics
WebGL|Browser API for GPU accelerated graphics
WebXR|Browser API for compatible AR and VR devices
Mesh|Geometry combined with material
Shader|Program executed on the GPU
Raycasting|Testing intersections along a ray
Delta time|Time elapsed between frames
Animation loop|Repeated update and rendering cycle
Collision detection|Determining whether objects intersect
GLB|Binary glTF 3D asset format
Spatial UI|Interface positioned in 3D space
VideoTexture|Texture sourced from video frames
Capability detection|Checking supported device or browser features
Responsive design|Adapting layouts to screen sizes
Adaptive UI|Changing interface behavior to suit a platform
Input abstraction|Mapping different inputs to shared actions
Feature gating|Conditionally enabling functionality
Progressive enhancement|Adding features when capabilities support them
Feature parity|Equivalent core functionality across platforms
Cross-platform architecture|Shared foundation supporting multiple platforms`,
'Performance & Debugging':`Performance profiling|Measuring resources to identify bottlenecks
CPU bottleneck|Performance limited by processor work
GPU bottleneck|Performance limited by graphics processing
Draw call|Command requesting rendering of geometry
Baked lighting|Lighting calculated in advance
Dynamic lighting|Lighting calculated at runtime
Occlusion culling|Skipping objects hidden by others
Frustum culling|Skipping objects outside the camera view
GPU instancing|Efficiently rendering repeated shared geometry
Object pooling|Reusing objects instead of repeatedly creating them
Level of detail (LOD)|Simpler representations when less detail is needed
Billboard|Flat surface often facing the camera
Normal map|Texture simulating surface detail through shading normals
Overdraw|Rendering multiple fragments over the same pixels
Texture compression|Reducing texture storage or memory requirements
Polygon budget|Limit on geometry complexity
Performance budget|Defined limits for time or resource usage
Lazy loading|Loading resources when needed
Asynchronous loading|Loading without blocking main execution
Memory leak|Memory unnecessarily retained
Network throttling|Simulating slower network conditions
Perceived performance|How responsive an application feels
Execution tracing|Following runtime operation sequences
Fault isolation|Narrowing a problem to its affected component
Root cause analysis|Identifying the underlying reason for a problem
Instrumentation|Adding logs or measurements to observe behavior
Breakpoint|Debugging marker that pauses execution
Regression testing|Checking changes have not broken existing features
Compatibility testing|Testing across devices and environments
Hypothesis testing|Testing proposed explanations against evidence`,
'AI & Backend Integration':`LLM|Large language model
API|Interface for software communication
API authentication|Verifying authorization to access an API
API key|Credential identifying or authorizing API requests
Backend|Server-side logic and data handling
Tokenization|Breaking text into model-processable units
System prompt|Instructions defining intended model behavior
Guardrails|Controls constraining AI behavior
Input moderation|Checking user input for disallowed content
Output moderation|Checking generated responses before display
RAG|Retrieving relevant information to ground generation
Knowledge grounding|Connecting responses to reliable information
Hallucination|Inaccurate or unsupported AI-generated claim
Context window|Amount of information a model can process at once
Conversation history|Previous messages used as context
Latency|Delay between request and response
Streaming|Receiving output incrementally
Speech-to-text|Converting spoken audio to text
Text-to-speech|Converting text to spoken audio
Visemes|Visual mouth shapes associated with speech sounds
Lip synchronization|Matching mouth animation to speech
Structured output|Responses conforming to a defined schema
Fallback response|Alternative when the primary response fails
Conversational redirection|Guiding conversation toward an appropriate topic
Hybrid AI architecture|Combining traditional programming and generative AI
Deterministic behavior|Same result from identical inputs and state
Non-deterministic behavior|Potentially different results from equivalent conditions
Dialogue tree|Predefined branching conversations
Intent recognition|Identifying what a user wants to accomplish
Request routing|Selecting the system to handle a request
Human-in-the-loop|Human oversight in an automated workflow
Prompt engineering|Designing instructions and context for AI
AI governance|Policies for responsible AI usage
Asset provenance|Documenting asset origins and history
Data governance|Policies for managing and protecting data`,
'JavaScript Fundamentals':`Variable|Named binding referencing a value
const|Binding that cannot be reassigned
let|Block-scoped reassignable binding
Array|Ordered collection of values
Object|Collection of properties and values
Function|Reusable executable code
Event listener|Function registered to respond to an event
Promise|Represents an eventual asynchronous result
async|Declares a function returning a Promise
await|Pauses async execution until a Promise settles
JSON|Text-based structured data format
fetch|JavaScript API for network requests
Callback|Function passed for later execution
Scope|Region where a binding is accessible
Ternary operator|Conditional expression using ? and :
break|Exits nearest loop or switch
continue|Skips remainder of current loop iteration`,
'Accessibility & UX':`Multimodal feedback|Feedback through multiple sensory channels
Focus management|Controlling which element receives keyboard input
Input parity|Equivalent functionality through different inputs
Sequential focus navigation|Moving through elements in a defined order
Cognitive accessibility|Reducing comprehension and attention barriers
Inclusive design|Designing for diverse needs and abilities
Usability testing|Observing users to identify interaction problems
User experience friction|Unnecessary obstacles to interaction
POUR|Perceivable operable understandable robust
WCAG|Web Content Accessibility Guidelines`,
'Project & Creative Strategy':`Requirements elicitation|Discovering and clarifying requirements
Stakeholder discovery|Understanding stakeholder needs and constraints
Audience analysis|Identifying intended users and their needs
Business objectives|Outcomes an organization wants to achieve
Art direction|Guiding a project's visual identity
Content strategy|Planning information and its delivery
Project scope|Agreed work and deliverables
Triple constraint|Relationship between scope time and cost
Scope creep|Uncontrolled expansion of requirements
Milestone|Significant project checkpoint
Acceptance criteria|Conditions a deliverable must satisfy
Technical feasibility|Whether a solution is achievable within constraints
Resource allocation|Distributing people time and budget
MVP|Smallest usable product testing core value
Proof of concept|Demonstration of technical feasibility
Vertical slice|Polished representative portion of a larger experience
Impact-effort analysis|Prioritizing by value and implementation effort
Quick wins|High-value low-effort tasks
Timeboxing|Allocating a fixed time to an activity
Feature deferral|Moving functionality to a later phase
Iterative development|Repeatedly building testing and refining
Technical trade-off|Accepting a limitation for another benefit
Visual fidelity|Quality and accuracy of visual representation
Stakeholder alignment|Establishing shared expectations
Toolchain assessment|Evaluating available production tools
Make-or-buy analysis|Deciding whether to create or purchase a resource
Asset procurement|Acquiring project assets
Intellectual property compliance|Following ownership and usage rights
Commercial licensing|Permission for commercial use
Time to market|Time required to deliver a product
Total cost of ownership|Development operation and maintenance costs
Distribution friction|Obstacles to accessing a product
Technology agnostic|Choosing technology based on requirements
Codebase familiarization|Learning existing code organization and behavior
Reference implementation|Existing implementation used as an example
Technical autonomy|Working independently while knowing when to seek help`};
