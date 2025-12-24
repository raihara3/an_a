import { h } from "preact";
import { useState, useEffect } from "preact/hooks";

export function Settings({ onStart }) {
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAudioDevices();
  }, []);

  async function loadAudioDevices() {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const audioInputDevices = allDevices.filter(
        (device) => device.kind === "audioinput"
      );
      setDevices(audioInputDevices);
      if (audioInputDevices.length > 0) {
        setSelectedDeviceId(audioInputDevices[0].deviceId);
      }
    } catch (error) {
      setError(
        "マイクへのアクセスが拒否されました。ブラウザの設定を確認してください。"
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleStart() {
    const device = devices.find((d) => d.deviceId === selectedDeviceId);
    if (device) {
      onStart(device);
    }
  }

  if (isLoading) {
    return h(
      "div",
      { class: "flex items-center justify-center min-h-screen" },
      h("p", { class: "text-gray-400" }, "オーディオデバイスを読み込み中...")
    );
  }

  if (error) {
    return h(
      "div",
      { class: "flex items-center justify-center min-h-screen" },
      h(
        "div",
        { class: "text-center" },
        h("p", { class: "text-red-400 mb-4" }, error),
        h(
          "button",
          {
            class: "px-4 py-2 bg-blue-600 rounded hover:bg-blue-700",
            onClick: () => {
              setError(null);
              setIsLoading(true);
              loadAudioDevices();
            },
          },
          "再試行"
        )
      )
    );
  }

  return h(
    "div",
    { class: "flex flex-col items-center justify-center min-h-screen p-8" },
    h(
      "div",
      { class: "w-full max-w-md" },
      h("h1", { class: "text-3xl font-bold text-center mb-2" }, "an_a"),
      h(
        "p",
        { class: "text-gray-400 text-center mb-8" },
        "聞きこぼしをサポート"
      ),

      h(
        "div",
        { class: "mb-6" },
        h(
          "label",
          { class: "block text-sm font-medium mb-2" },
          "入力オーディオデバイス"
        ),
        h(
          "select",
          {
            class:
              "w-full p-3 bg-gray-800 border border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent",
            value: selectedDeviceId,
            onChange: (event) => setSelectedDeviceId(event.target.value),
          },
          devices.map((device) =>
            h(
              "option",
              { key: device.deviceId, value: device.deviceId },
              device.label || `マイク ${device.deviceId.slice(0, 8)}`
            )
          )
        )
      ),

      h(
        "p",
        { class: "text-sm text-gray-500 mb-6" },
        "システムオーディオを収録する場合は、BlackHole等の仮想オーディオデバイスを選択してください。"
      ),

      h(
        "button",
        {
          class:
            "w-full py-3 bg-blue-600 rounded-lg font-medium hover:bg-blue-700 transition-colors",
          onClick: handleStart,
          disabled: !selectedDeviceId,
        },
        "確定"
      )
    )
  );
}
