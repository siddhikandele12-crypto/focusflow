import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Check,
  Copy,
  Mic,
  MicOff,
  PhoneOff,
  Video,
  VideoOff,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useActor } from "../hooks/useActor";
import {
  useAddIceCandidate,
  useCreateRoom,
  useGetRoomState,
  useJoinRoom,
  useLeaveRoom,
  useSetAnswer,
  useSetOffer,
} from "../hooks/useQueries";

const ICE_SERVERS = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
];

type CallState = "idle" | "inRoom" | "calling";

export function VideoCallPortal() {
  const { actor } = useActor();
  const [callState, setCallState] = useState<CallState>("idle");
  const [roomCode, setRoomCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [isCreator, setIsCreator] = useState(false);
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [copied, setCopied] = useState(false);
  const [answerSent, setAnswerSent] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidate[]>([]);
  const processedCandidatesRef = useRef<Set<string>>(new Set());

  const createRoom = useCreateRoom();
  const joinRoom = useJoinRoom();
  const leaveRoom = useLeaveRoom();
  const setOffer = useSetOffer();
  const setAnswer = useSetAnswer();
  const addIceCandidate = useAddIceCandidate();

  const pollEnabled = callState === "inRoom" || callState === "calling";
  const { data: roomState } = useGetRoomState(roomCode || null, pollEnabled);

  const initMedia = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });
    localStreamRef.current = stream;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
    }
    return stream;
  };

  const createPeerConnection = useCallback(
    (stream: MediaStream, code: string) => {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pcRef.current = pc;

      for (const track of stream.getTracks()) {
        pc.addTrack(track, stream);
      }

      pc.ontrack = (event) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = event.streams[0];
        }
        setCallState("calling");
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && code) {
          addIceCandidate.mutate({
            roomCode: code,
            candidate: {
              candidate: event.candidate.candidate,
              sdpMid: event.candidate.sdpMid ?? undefined,
              sdpMLineIndex:
                event.candidate.sdpMLineIndex != null
                  ? BigInt(event.candidate.sdpMLineIndex)
                  : undefined,
            },
          });
        }
      };

      return pc;
    },
    [addIceCandidate],
  );

  const handleCreateRoom = async () => {
    try {
      const stream = await initMedia();
      const code = await createRoom.mutateAsync();
      setRoomCode(code);
      setIsCreator(true);
      setCallState("inRoom");

      const pc = createPeerConnection(stream, code);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await setOffer.mutateAsync({
        roomCode: code,
        offer: JSON.stringify(offer),
      });
    } catch {
      toast.error("Failed to create room");
    }
  };

  const handleJoinRoom = async () => {
    if (!joinCode.trim()) return;
    try {
      const stream = await initMedia();
      await joinRoom.mutateAsync(joinCode.trim());
      setRoomCode(joinCode.trim());
      setIsCreator(false);
      setCallState("inRoom");
      createPeerConnection(stream, joinCode.trim());
    } catch {
      toast.error("Failed to join room");
    }
  };

  // Poll room state and handle signaling
  useEffect(() => {
    if (!roomState || !pcRef.current) return;
    const pc = pcRef.current;

    const processRemoteOffer = async () => {
      if (
        !isCreator &&
        roomState.creatorOffer &&
        !answerSent &&
        pc.signalingState === "stable"
      ) {
        try {
          const offer = JSON.parse(roomState.creatorOffer);
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await setAnswer.mutateAsync({
            roomCode,
            answer: JSON.stringify(answer),
          });
          setAnswerSent(true);
          for (const c of pendingCandidatesRef.current) {
            await pc.addIceCandidate(c).catch(() => {});
          }
          pendingCandidatesRef.current = [];
        } catch {
          /* signaling error */
        }
      }
    };

    const processRemoteAnswer = async () => {
      if (
        isCreator &&
        roomState.participantAnswer &&
        pc.signalingState === "have-local-offer"
      ) {
        try {
          const answer = JSON.parse(roomState.participantAnswer);
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
          for (const c of pendingCandidatesRef.current) {
            await pc.addIceCandidate(c).catch(() => {});
          }
          pendingCandidatesRef.current = [];
        } catch {
          /* signaling error */
        }
      }
    };

    const processRemoteCandidates = async () => {
      const candidates = isCreator
        ? roomState.participantIceCandidates
        : roomState.creatorIceCandidates;
      for (const c of candidates) {
        const key = c.candidate;
        if (processedCandidatesRef.current.has(key)) continue;
        processedCandidatesRef.current.add(key);
        const iceCandidate = new RTCIceCandidate({
          candidate: c.candidate,
          sdpMid: c.sdpMid,
          sdpMLineIndex:
            c.sdpMLineIndex != null ? Number(c.sdpMLineIndex) : undefined,
        });
        if (pc.remoteDescription) {
          await pc.addIceCandidate(iceCandidate).catch(() => {});
        } else {
          pendingCandidatesRef.current.push(iceCandidate);
        }
      }
    };

    processRemoteOffer();
    processRemoteAnswer();
    processRemoteCandidates();
  }, [roomState, isCreator, answerSent, roomCode, setAnswer]);

  const handleLeave = async () => {
    if (roomCode) {
      await leaveRoom.mutateAsync(roomCode).catch(() => {});
    }
    pcRef.current?.close();
    pcRef.current = null;
    if (localStreamRef.current) {
      for (const t of localStreamRef.current.getTracks()) {
        t.stop();
      }
    }
    localStreamRef.current = null;
    setCallState("idle");
    setRoomCode("");
    setJoinCode("");
    setIsCreator(false);
    setAnswerSent(false);
    processedCandidatesRef.current = new Set();
    pendingCandidatesRef.current = [];
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
  };

  const toggleMic = () => {
    if (localStreamRef.current) {
      for (const t of localStreamRef.current.getAudioTracks()) {
        t.enabled = !micEnabled;
      }
    }
    setMicEnabled((m) => !m);
  };

  const toggleCam = () => {
    if (localStreamRef.current) {
      for (const t of localStreamRef.current.getVideoTracks()) {
        t.enabled = !camEnabled;
      }
    }
    setCamEnabled((c) => !c);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Room code copied!");
  };

  if (callState === "idle") {
    return (
      <div className="flex flex-col sm:flex-row gap-6 items-start justify-center py-4">
        <div className="flex flex-col gap-3 flex-1">
          <h3 className="text-sm font-semibold text-foreground">
            Create a Room
          </h3>
          <p className="text-xs text-muted-foreground">
            Start a video call and share the room code with a friend.
          </p>
          <Button
            onClick={handleCreateRoom}
            disabled={createRoom.isPending || !actor}
            className="bg-teal text-primary-foreground hover:opacity-90"
            data-ocid="videocall.create.button"
          >
            <Video className="w-4 h-4 mr-2" /> Create Room
          </Button>
        </div>

        <div className="w-px bg-border hidden sm:block self-stretch" />

        <div className="flex flex-col gap-3 flex-1">
          <h3 className="text-sm font-semibold text-foreground">Join a Room</h3>
          <p className="text-xs text-muted-foreground">
            Enter a room code to join a friend's call.
          </p>
          <div className="flex gap-2">
            <Input
              placeholder="Room code..."
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleJoinRoom()}
              className="flex-1 bg-muted/30 border-border"
              data-ocid="videocall.join.input"
            />
            <Button
              onClick={handleJoinRoom}
              disabled={joinRoom.isPending || !joinCode.trim() || !actor}
              className="bg-teal text-primary-foreground hover:opacity-90"
              data-ocid="videocall.join.button"
            >
              Join
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {isCreator && (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-teal/10 border border-teal/30">
          <span className="text-xs text-muted-foreground">Room code:</span>
          <span className="font-mono text-sm font-semibold text-teal">
            {roomCode}
          </span>
          <button
            type="button"
            onClick={copyCode}
            className="text-muted-foreground hover:text-teal transition-colors"
            data-ocid="videocall.copy.button"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative rounded-xl overflow-hidden bg-muted/40 aspect-video">
          {/* biome-ignore lint/a11y/useMediaCaption: live video feed */}
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover"
            data-ocid="videocall.canvas_target"
          />
          <span className="absolute bottom-2 left-2 text-xs bg-black/60 px-2 py-0.5 rounded text-white">
            You
          </span>
          {!camEnabled && (
            <div className="absolute inset-0 bg-muted/80 flex items-center justify-center">
              <VideoOff className="w-8 h-8 text-muted-foreground" />
            </div>
          )}
        </div>
        <div className="relative rounded-xl overflow-hidden bg-muted/40 aspect-video">
          {/* biome-ignore lint/a11y/useMediaCaption: live video feed */}
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
            data-ocid="videocall.canvas_target"
          />
          {callState !== "calling" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
              <div className="w-8 h-8 rounded-full border-2 border-teal/40 border-t-teal animate-spin" />
              <span className="text-xs text-muted-foreground">
                Waiting for peer...
              </span>
            </div>
          )}
          <span className="absolute bottom-2 left-2 text-xs bg-black/60 px-2 py-0.5 rounded text-white">
            Peer
          </span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3">
        <Button
          size="sm"
          variant="outline"
          onClick={toggleMic}
          className={`border-border ${
            !micEnabled ? "text-destructive border-destructive/40" : ""
          }`}
          data-ocid="videocall.mic.toggle"
        >
          {micEnabled ? (
            <Mic className="w-4 h-4" />
          ) : (
            <MicOff className="w-4 h-4" />
          )}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={toggleCam}
          className={`border-border ${
            !camEnabled ? "text-destructive border-destructive/40" : ""
          }`}
          data-ocid="videocall.camera.toggle"
        >
          {camEnabled ? (
            <Video className="w-4 h-4" />
          ) : (
            <VideoOff className="w-4 h-4" />
          )}
        </Button>
        <Button
          size="sm"
          onClick={handleLeave}
          className="bg-destructive text-destructive-foreground hover:opacity-90"
          data-ocid="videocall.leave.button"
        >
          <PhoneOff className="w-4 h-4 mr-1" /> Leave
        </Button>
      </div>
    </div>
  );
}
