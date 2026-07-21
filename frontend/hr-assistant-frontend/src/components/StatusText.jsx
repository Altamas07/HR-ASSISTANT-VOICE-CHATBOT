export default function StatusText({ state }) {

    const getStatus = () => {

        switch (state) {

            case "listening":

                return {
                    title: "Listening...",
                    subtitle: "Ask me anything about employees, payroll, attendance or leave."
                };

            case "thinking":

                return {
                    title: "Thinking...",
                    subtitle: "Analyzing your request..."
                };

            case "speaking":

                return {
                    title: "Speaking...",
                    subtitle: "Please wait while I finish speaking."
                };

            case "paused":

                return {
                    title: "Paused",
                    subtitle: "Tap the orb or refresh to continue."
                };

            default:

                return {
                    title: "Ready",
                    subtitle: "Initializing voice assistant..."
                };

        }

    };

    const status = getStatus();

    return (

        <div className="status-container">

            <h2>{status.title}</h2>

            <p>{status.subtitle}</p>

        </div>

    );

}