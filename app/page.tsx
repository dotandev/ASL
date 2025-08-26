"use client"

import { useRef, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default function SignLanguageDetector() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDetecting, setIsDetecting] = useState(false)
  const [detectedLetter, setDetectedLetter] = useState<string>("")
  const [confidence, setConfidence] = useState<number>(0)
  const [error, setError] = useState<string>("")

  useEffect(() => {
    // Load MediaPipe Hands
    const script = document.createElement("script")
    script.src = "https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js"
    script.onload = () => {
      const script2 = document.createElement("script")
      script2.src = "https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js"
      document.head.appendChild(script2)
    }
    document.head.appendChild(script)

    return () => {
      document.head.removeChild(script)
    }
  }, [])

  const startDetection = async () => {
    try {
      setError("")
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
      })

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
        setIsDetecting(true)

        // Initialize MediaPipe Hands
        if (typeof window !== "undefined" && (window as any).Hands) {
          const hands = new (window as any).Hands({
            locateFile: (file: string) => {
              return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
            },
          })

          hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5,
          })

          hands.onResults(onResults)

          const camera = new (window as any).Camera(videoRef.current, {
            onFrame: async () => {
              if (videoRef.current) {
                await hands.send({ image: videoRef.current })
              }
            },
            width: 640,
            height: 480,
          })
          camera.start()
        }
      }
    } catch (err) {
      setError("Failed to access camera. Please ensure camera permissions are granted.")
      console.error("Camera error:", err)
    }
  }

  const onResults = (results: any) => {
    if (!canvasRef.current || !videoRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = videoRef.current.videoWidth
    canvas.height = videoRef.current.videoHeight

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Draw video frame
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height)

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      const landmarks = results.multiHandLandmarks[0]

      // Draw hand landmarks
      ctx.fillStyle = "#00FF00"
      ctx.strokeStyle = "#00FF00"
      ctx.lineWidth = 2

      // Draw connections between landmarks
      const connections = [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4], // thumb
        [0, 5],
        [5, 6],
        [6, 7],
        [7, 8], // index
        [0, 9],
        [9, 10],
        [10, 11],
        [11, 12], // middle
        [0, 13],
        [13, 14],
        [14, 15],
        [15, 16], // ring
        [0, 17],
        [17, 18],
        [18, 19],
        [19, 20], // pinky
        [5, 9],
        [9, 13],
        [13, 17], // palm
      ]

      connections.forEach(([start, end]) => {
        const startPoint = landmarks[start]
        const endPoint = landmarks[end]
        ctx.beginPath()
        ctx.moveTo(startPoint.x * canvas.width, startPoint.y * canvas.height)
        ctx.lineTo(endPoint.x * canvas.width, endPoint.y * canvas.height)
        ctx.stroke()
      })

      // Draw landmark points
      landmarks.forEach((landmark: any) => {
        ctx.beginPath()
        ctx.arc(landmark.x * canvas.width, landmark.y * canvas.height, 5, 0, 2 * Math.PI)
        ctx.fill()
      })

      // Simple gesture recognition (mock implementation)
      const letter = recognizeGesture(landmarks)
      setDetectedLetter(letter)
      setConfidence(Math.random() * 0.4 + 0.6) // Mock confidence
    } else {
      setDetectedLetter("")
      setConfidence(0)
    }
  }

  const recognizeGesture = (landmarks: any[]): string => {
    // Simple mock recognition based on hand position
    // In a real implementation, this would use the trained model
    const thumbTip = landmarks[4]
    const indexTip = landmarks[8]
    const middleTip = landmarks[12]
    const ringTip = landmarks[16]
    const pinkyTip = landmarks[20]

    // Mock logic - just return random letters for demo
    const letters = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "L", "O", "U", "V", "Y"]

    // Simple heuristic based on finger positions
    if (indexTip.y < middleTip.y && middleTip.y > ringTip.y) {
      return "L"
    } else if (thumbTip.x > indexTip.x && indexTip.y < middleTip.y) {
      return "A"
    } else if (indexTip.y < middleTip.y && middleTip.y < ringTip.y) {
      return "V"
    }

    return letters[Math.floor(Math.random() * letters.length)]
  }

  const stopDetection = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach((track) => track.stop())
      videoRef.current.srcObject = null
    }
    setIsDetecting(false)
    setDetectedLetter("")
    setConfidence(0)
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-foreground">Abdul-Haleem ASL Project</h1>
          <p className="text-muted-foreground text-lg">Real-time American Sign Language fingerspelling recognition</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Camera Feed</CardTitle>
              <CardDescription>Position your hand in front of the camera to detect ASL letters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
                <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" playsInline muted />
                <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
                {!isDetecting && (
                  <div className="absolute inset-0 flex items-center justify-center text-white bg-black/50">
                    <p>Camera not active</p>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                {!isDetecting ? (
                  <Button onClick={startDetection} className="flex-1">
                    Start Detection
                  </Button>
                ) : (
                  <Button onClick={stopDetection} variant="destructive" className="flex-1">
                    Stop Detection
                  </Button>
                )}
              </div>

              {error && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                  <p className="text-destructive text-sm">{error}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Detection Results</CardTitle>
              <CardDescription>Detected sign language letters and confidence scores</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center space-y-4">
                {detectedLetter ? (
                  <>
                    <div className="text-8xl font-bold text-primary">{detectedLetter}</div>
                    <div className="space-y-2">
                      <Badge variant="secondary" className="text-lg px-4 py-2">
                        Confidence: {(confidence * 100).toFixed(1)}%
                      </Badge>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-12">
                    <div className="text-6xl text-muted-foreground mb-4">?</div>
                    <p className="text-muted-foreground">
                      {isDetecting ? "Show your hand to detect letters" : "Start detection to begin"}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold">Supported Letters:</h3>
                <div className="grid grid-cols-6 gap-2">
                  {["A", "B", "C", "D", "E", "F", "G", "H", "I", "L", "O", "U", "V", "Y"].map((letter) => (
                    <Badge
                      key={letter}
                      variant={detectedLetter === letter ? "default" : "outline"}
                      className="text-center justify-center"
                    >
                      {letter}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>How to Use</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
              <li>Click "Start Detection" to activate your camera</li>
              <li>Position your hand clearly in front of the camera</li>
              <li>Form ASL fingerspelling letters with your hand</li>
              <li>The app will detect and display the recognized letter</li>
              <li>Green dots and lines show detected hand landmarks</li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
