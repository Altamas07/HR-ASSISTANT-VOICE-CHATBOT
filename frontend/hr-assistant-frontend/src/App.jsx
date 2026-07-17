import { useState, useRef, useEffect } from 'react'

const API_URL = '/ai/chat'

function newConversationId() {
  return (crypto.randomUUID && crypto.randomUUID()) || String(Date.now())
}

function Mark({ size = 44 }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "14px",
        background: "linear-gradient(135deg,#2563eb,#4f46e5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#fff",
        fontWeight: "800",
        fontSize: size > 50 ? "26px" : "18px",
        boxShadow: "0 10px 25px rgba(37,99,235,.35)"
      }}
    >
      HR
    </div>
  )
}


function TypingDots() {
  return (
    <div className="typing-container">

      <div className="typing-avatar">
        HR
      </div>

      <div className="typing-box">

        <span></span>
        <span></span>
        <span></span>

      </div>

    </div>
  )
}


function MicIcon({ active }) {
  return (
   <svg width="32" height="32" viewBox="0 0 24 24" fill="none">

      <path
        d="M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3Z"
        stroke={active ? '#c0392b' : 'currentColor'}
        strokeWidth="1.6"
      />

      <path
        d="M19 11a7 7 0 0 1-14 0M12 18v3"
        stroke={active ? '#c0392b' : 'currentColor'}
        strokeWidth="1.6"
        strokeLinecap="round"
      />

    </svg>
  )
}


function SpeakerIcon({ playing }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">

      <path
        d="M4 9v6h4l5 4V5L8 9H4Z"
        stroke={playing ? "#fff" : "currentColor"}
        strokeWidth="1.5"
      />

      <path
        d="M16.5 8.5a5 5 0 0 1 0 7"
        stroke={playing ? "#fff" : "currentColor"}
        strokeWidth="1.5"
        strokeLinecap="round"
      />

    </svg>
  )
}



export default function App() {

  const [conversationId,setConversationId] = useState(newConversationId)

  const [messages,setMessages] = useState([
    {
      role:'assistant',
      content:
      "Hello, I'm your HR Assistant. Ask me about leave policies, onboarding, benefits, or anything else HR-related.",
    },
  ])

  const [input,setInput] = useState('')
  const [isSending,setIsSending] = useState(false)
  const [error,setError] = useState(null)
  const [isRecording,setIsRecording] = useState(false)
  const [isTranscribing,setIsTranscribing] = useState(false)
  const [speakingIndex,setSpeakingIndex] = useState(null)
const [voiceMode,setVoiceMode] = useState(false)
  const scrollRef = useRef(null)

  const audioPlayerRef = useRef(null)
const recognitionRef = useRef(null)
const silenceTimerRef = useRef(null)
  const [generatingAudioIndex,setGeneratingAudioIndex] = useState(null)

useEffect(() => {

  if (scrollRef.current) {

    scrollRef.current.scrollTop =
      scrollRef.current.scrollHeight;

  }

}, [messages, isSending]);

useEffect(() => {

  const timer = setTimeout(() => {

    toggleRecording();

  }, 800);

  return () => clearTimeout(timer);

}, []);
  async function sendMessage(){

    const text=input.trim()

    if(!text || isSending)
      return


    const userMessage={
      role:'user',
      content:text
    }


    setMessages(prev=>[
      ...prev,
      userMessage
    ])

    setInput('')
    setIsSending(true)
    setError(null)


    try{

      const res = await fetch(API_URL,{
        method:'POST',
        headers:{
          'Content-Type':'application/json'
        },
        body:JSON.stringify({
          message:text,
          conversationId
        })
      })


      if(!res.ok)
        throw new Error()


      const data=await res.json()


      const newIndex=messages.length+1


      setMessages(prev=>[
        ...prev,
        {
          role:'assistant',
          content:data.message
        }
      ])


      speakMessage(data.message,newIndex)


    }
    catch(err){

      setError(
        "Couldn't reach the HR Assistant. Check that the backend is running, then try again."
      )

    }
    finally{

      setIsSending(false)

    }

  }
async function sendVoiceMessage(text) {

  if (!text.trim() || isSending)
    return;

  setIsSending(true);
  setError(null);

  try {

    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: text,
        conversationId
      })
    });

    if (!res.ok)
      throw new Error();

    const data = await res.json();

    const newIndex = messages.length;

    setMessages(prev => [
      ...prev,
      {
        role: 'assistant',
        content: data.message,
        hidden: true
      }
    ]);

    await speakMessage(data.message, newIndex);

  }
  catch (err) {

    setError(
      "Couldn't reach the HR Assistant."
    );

  }
  finally {

    setIsSending(false);

  }

}

  function handleKeyDown(e){

    if(e.key==="Enter" && !e.shiftKey){

      e.preventDefault()
      sendMessage()

    }

  }

function toggleRecording() {

  // Don't start listening while AI is thinking or speaking
  if (isSending || speakingIndex !== null)
    return;

  if (isRecording) {

    recognitionRef.current?.stop();
    return;

  }

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {

    setError(
      "Speech recognition is not supported in this browser."
    );

    return;

  }

  const recognition = new SpeechRecognition();

  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = "en-US";

  let finalText = "";

  recognition.onstart = () => {

    setIsRecording(true);
    setError(null);

  };

  recognition.onresult = (event) => {

    clearTimeout(silenceTimerRef.current);

    let transcript = "";

    for (
      let i = event.resultIndex;
      i < event.results.length;
      i++
    ) {

      transcript += event.results[i][0].transcript;

      if (event.results[i].isFinal) {

        finalText += event.results[i][0].transcript;

      }

    }

    const textToSend = finalText.trim() || transcript.trim();

    silenceTimerRef.current = setTimeout(() => {

      if (!textToSend) return;

      recognition.stop();

      sendVoiceMessage(textToSend);

    }, 700);

  };

  recognition.onerror = (event) => {

    console.log(event.error);

    setIsRecording(false);

  };

  recognition.onend = () => {

    setIsRecording(false);

  };

  recognitionRef.current = recognition;

  recognition.start();

}async function transcribeAudio(audioBlob){

  setIsRecording(false)
  setIsTranscribing(true)


  try{

    const res = await fetch('/ai/stt',{
      method:'POST',
      headers:{
        'Content-Type':'audio/webm'
      },
      body:audioBlob
    })


    if(!res.ok)
      throw new Error()


    const data = await res.json()


    if(data.transcript.trim()){

      setVoiceMode(true)

      // directly send voice query
      sendVoiceMessage(data.transcript)

    }


  }
  catch(err){

    setError(
      "Couldn't transcribe that. Check your Deepgram key."
    )

  }
  finally{

    setIsTranscribing(false)

  }

}async function speakMessage(text, index) {

  if (speakingIndex === index) {

    audioPlayerRef.current?.pause();
    setSpeakingIndex(null);
    return;

  }

  setGeneratingAudioIndex(index);

  try {

    const res = await fetch('/ai/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text
      })
    });

    if (!res.ok)
      throw new Error();

    const audioBlob = await res.blob();

    const audioUrl = URL.createObjectURL(audioBlob);

    if (audioPlayerRef.current) {

      audioPlayerRef.current.pause();

    }

const audio = new Audio();

audio.preload = "auto";

audio.src = audioUrl;
    audioPlayerRef.current = audio;

    setSpeakingIndex(index);

    audio.onended = () => {

      setSpeakingIndex(null);

      URL.revokeObjectURL(audioUrl);

      // Automatically listen again after speaking
      setTimeout(() => {

        if (!isSending && !isRecording) {

          toggleRecording();

        }

      }, 500);

    };

   audio.play().catch(console.error);

  }
  catch (err) {

    setSpeakingIndex(null);

    setError(
      "Couldn't play that reply as audio."
    );

  }
  finally {

    setGeneratingAudioIndex(null);

  }

}
function startNewConversation(){

  setConversationId(newConversationId())


  setMessages([
    {
      role:'assistant',
      content:
      "New conversation started. What would you like to know?"
    }
  ])


  setError(null)

}



return (

<div className="page">


<header className="header">


<div className="header-identity">


<Mark/>


<div>


<h1>
HR Assistant
</h1>


<p>
AI Powered HR Knowledge Assistant
</p>



<div className="status">

<span className="status-dot"></span>

Online

</div>



</div>


</div>



<button
className="new-chat-btn"
onClick={startNewConversation}
>

+ New Chat

</button>



</header>





<main className="chat" ref={scrollRef}>


{
messages.length===1 &&


<div className="welcome-card">


<div className="welcome-logo">

<Mark size={80}/>

</div>



<h2>
Welcome to HR Assistant
</h2>



<p>

AI powered HR knowledge companion.

Ask me anything related to HR,
workplace policies,
employee benefits,
recruitment,
or career guidance.

</p>



<div className="chips">

<span>Leave Policy</span>

<span>Interview Tips</span>

<span>Probation</span>

<span>Gratuity</span>

</div>


</div>

}





{
messages.map((m,i)=>(
m.hidden ? null :


<div
key={i}
className={`row ${m.role}`}
>



<div
className={`bubble-wrap ${m.role}`}
>



{
m.role==="assistant" &&

<div className="avatar assistant-avatar">

HR

</div>

}



{
m.role==="user" &&

<div className="avatar user-avatar">

YOU

</div>

}




<div className={`bubble ${m.role}`}>

{m.content}

</div>



{
m.role==="assistant" && !m.hidden &&
<button

className={`speak-btn ${
speakingIndex===i ? "playing":""
}`}


onClick={()=>
speakMessage(m.content,i)
}


disabled={
generatingAudioIndex===i
}

>


{
generatingAudioIndex===i

?

<div className="loader-ring"></div>

:

<SpeakerIcon
playing={
speakingIndex===i
}
/>

}


</button>

}



</div>


</div>


))

}






{
isSending &&

<div className="row assistant">

<div className="bubble assistant">

<TypingDots/>

</div>

</div>

}





{
error &&

<div className="error-banner">

{error}

</div>

}


</main>




<footer className="composer">

    <div className="voice-container">

        <button
            className={`mic-btn ${isRecording ? "recording" : ""}`}
            onClick={toggleRecording}
            disabled={isTranscribing || isSending}
        >
            <MicIcon active={isRecording} />
        </button>

        <div className="voice-status">

            {
                isRecording
                    ? "🎤 Listening..."
                    : isSending
                    ? "🤖 Thinking..."
                    : speakingIndex !== null
                    ? "🔊 Speaking..."
                    : "🎙️ Voice Mode"

            }

        </div>

    </div>

</footer>


<style>{`

/* CSS PART */

.page{

height:100vh;
display:flex;
flex-direction:column;
max-width:900px;
margin:auto;
background:
radial-gradient(circle at top right,#dbeafe,transparent 30%),
linear-gradient(180deg,#f8fbff,#eef4ff);

overflow:hidden;

}



/* Header */

.header{

display:flex;
justify-content:space-between;
align-items:center;

padding:20px 24px;

background:rgba(255,255,255,.8);

backdrop-filter:blur(14px);

border-bottom:1px solid #e2e8f0;

}



.header-identity{

display:flex;
align-items:center;
gap:12px;

}
.voice-status{

font-size:16px;

font-weight:600;

color:#475569;

text-align:center;

}


.mic-btn{

width:80px;

height:80px;

border-radius:50%;

border:none;

background:linear-gradient(135deg,#2563eb,#4f46e5);

display:flex;

justify-content:center;

align-items:center;

cursor:pointer;

color:white;

box-shadow:0 10px 35px rgba(37,99,235,.35);

transition:.3s;

}
/* Avatar */

.avatar{

width:42px;
height:42px;

border-radius:50%;

display:flex;
justify-content:center;
align-items:center;

font-size:12px;
font-weight:700;

}



.assistant-avatar{

background:linear-gradient(135deg,#2563eb,#4f46e5);

color:white;

}



.user-avatar{

background:#e2e8f0;

color:#334155;

}




.bubble-wrap{

display:flex;
align-items:flex-end;
gap:8px;

max-width:78%;

}



.row.user{

justify-content:flex-end;

}

.voice-container{

display:flex;

flex-direction:column;

align-items:center;

justify-content:center;

gap:15px;

width:100%;

}

.bubble{

padding:16px 18px;

border-radius:20px;

line-height:1.6;

box-shadow:0 10px 25px rgba(15,23,42,.08);

}



.bubble.user{

background:linear-gradient(135deg,#2563eb,#4f46e5);

color:white;

}



.bubble.assistant{

background:white;

border:1px solid #e2e8f0;

}




.speak-btn{

width:38px;
height:38px;

border-radius:12px;

border:1px solid #dbe4f0;

background:white;

display:flex;

align-items:center;
justify-content:center;

cursor:pointer;

transition:.25s;

}



.speak-btn:hover{

background:#2563eb;

color:white;

}



.speak-btn.playing{

background:#2563eb;

color:white;

transform:scale(1.1);

}




.loader-ring{

width:16px;
height:16px;

border-radius:50%;

border:2px solid #cbd5e1;

border-top-color:#2563eb;

animation:spin .7s linear infinite;

}



@keyframes spin{

to{
transform:rotate(360deg)
}

}



/* Composer */

.composer{

display:flex;

justify-content:center;

align-items:center;

padding:25px;

background:white;

border-top:1px solid #e2e8f0;

}
@keyframes voicePulse{

0%{

transform:scale(1);

box-shadow:0 0 0 0 rgba(37,99,235,.5);

}

70%{

transform:scale(1.12);

box-shadow:0 0 0 18px rgba(37,99,235,0);

}

100%{

transform:scale(1);

box-shadow:0 0 0 0 rgba(37,99,235,0);

}

}


`}</style>


</div>

)

}
