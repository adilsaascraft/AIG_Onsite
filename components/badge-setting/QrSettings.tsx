'use client'

interface Props {
  qrSize: number
  setQrSize: (v: number) => void

  nameFontSize: number
  setNameFontSize: (v: number) => void

  nameWeight: number
  setNameWeight: (v: number) => void

  nameWidth: number
  setNameWidth: (v: number) => void

  regNumFontSize: number
  setRegNumFontSize: (v: number) => void

  regNumWeight: number
  setRegNumWeight: (v: number) => void

  regNumWidth: number
  setRegNumWidth: (v: number) => void
}

export function QrSettings({
  qrSize,
  setQrSize,

  nameFontSize,
  setNameFontSize,

  nameWeight,
  setNameWeight,

  nameWidth,
  setNameWidth,

  regNumFontSize,
  setRegNumFontSize,

  regNumWeight,
  setRegNumWeight,

  regNumWidth,
  setRegNumWidth,
}: Props) {
  return (
    <div className="rounded-lg border bg-card p-4 space-y-6">
      {/* ====================================================== */}
      {/* QR SETTINGS */}
      {/* ====================================================== */}

      <div>
        <h2 className="text-lg font-bold">QR Settings</h2>

        <p className="text-sm text-muted-foreground">
          Drag the QR code directly on the badge to position it. Use this to
          fine-tune its size.
        </p>
      </div>

      <Slider
        label="QR Size"
        value={qrSize}
        onChange={setQrSize}
        min={80}
        max={250}
      />

      {/* ====================================================== */}
      {/* NAME SETTINGS */}
      {/* ====================================================== */}

      <div className="border-t pt-5">
        <h2 className="text-lg font-bold">Name Settings</h2>

        <p className="text-sm text-muted-foreground">
          Drag the name directly on the badge to position it. Font size is a
          maximum — very long names shrink automatically to stay inside the
          badge.
        </p>
      </div>

      <Slider
        label="Name Font Size (max)"
        value={nameFontSize}
        onChange={setNameFontSize}
        min={12}
        max={48}
      />

      <Slider
        label="Font Weight"
        value={nameWeight}
        onChange={setNameWeight}
        min={400}
        max={900}
        step={100}
      />

      <Slider
        label="Name Width"
        value={nameWidth}
        onChange={setNameWidth}
        min={150}
        max={350}
      />

      {/* ====================================================== */}
      {/* REGISTRATION NUMBER SETTINGS */}
      {/* ====================================================== */}

      <div className="border-t pt-5">
        <h2 className="text-lg font-bold">Registration Number Settings</h2>

        <p className="text-sm text-muted-foreground">
          Drag the registration number directly on the badge to position it.
        </p>
      </div>

      <Slider
        label="Reg. Number Font Size (max)"
        value={regNumFontSize}
        onChange={setRegNumFontSize}
        min={10}
        max={32}
      />

      <Slider
        label="Reg. Number Font Weight"
        value={regNumWeight}
        onChange={setRegNumWeight}
        min={400}
        max={900}
        step={100}
      />

      <Slider
        label="Reg. Number Width"
        value={regNumWidth}
        onChange={setRegNumWidth}
        min={120}
        max={300}
      />
    </div>
  )
}

interface SliderProps {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
}

function Slider({
  label,
  value,
  onChange,
  min = -100,
  max = 100,
  step = 1,
}: SliderProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">{label}</label>

        <span className="text-xs rounded-md bg-muted px-2 py-1">{value}</span>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </div>
  )
}
