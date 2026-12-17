/* Ilustrasi sementara untuk review, tanpa foto atau logo resmi. */
export function Brand() {
  return (
    <span className="brand">
      <svg
        aria-hidden="true"
        viewBox="0 0 64 58"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      >
        <path d="M32 2v10M29 6h6M6 28Q24 22 32 10Q40 22 58 28L52 31H12ZM4 50h56M12 46h40M16 32v14m32-14v14M22 33v13m20-13v13M17 26h30M27 46v-6l5-4 5 4v6M23 54h18" />
      </svg>
      <span>
        Warung Bali
        <br />
        Sangeh
      </span>
    </span>
  );
}

function Palm() {
  return (
    <g fill="currentColor">
      <path d="M0 0Q28 70 4 159H-6Q20 65 0 0" />
      {[-85, -50, -14, 22, 58, 98].map((a) => (
        <path
          key={a}
          transform={`rotate(${a})`}
          d="M0 0Q42-56 95-4L75-12L82-5L53-15L63-6L39-12L44-5Q24-10 0 0"
        />
      ))}
    </g>
  );
}

export function Pavilion() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 360"
      className="scene"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="600" height="360" fill="#e6d7b6" />
      <circle cx="392" cy="107" r="74" fill="#fbefd0" />
      <path
        fill="#abae89"
        d="M0 185L160 96L240 148L337 100L520 183L600 139V360H0Z"
      />
      <path fill="#798665" d="M0 127Q130 152 191 218Q420 105 600 185V360H0Z" />
      <path fill="#485f49" d="M0 205Q240 286 600 163V360H0Z" />
      <g color="#344f3f">
        <g transform="translate(62 85) scale(1.5)">
          <Palm />
        </g>
        <g transform="translate(509 118) scale(-1.2 1.2)">
          <Palm />
        </g>
      </g>
      <g stroke="#332f24" strokeWidth="10">
        <path d="M170 172V300M211 166V295M411 172V300M368 172V295M291 64V104M158 188H424M162 259H420" />
      </g>
      <path
        fill="#925237"
        stroke="#523e2c"
        strokeWidth="5"
        d="M111 179Q242 132 291 78Q342 132 471 179L450 187H132Z"
      />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
        <path
          key={i}
          d={`M${238 + i * 10} 122L${149 + i * 28} 177`}
          stroke="#bb8254"
          strokeWidth="3"
        />
      ))}
      <path fill="#293d30" d="M0 286L149 305V284H432V302L600 252V360H0Z" />
      <path
        d="M218 298h145m-167 17h190m-210 19h228"
        stroke="#b69760"
        strokeWidth="5"
      />
    </svg>
  );
}

function Leaf() {
  return (
    <g>
      <path fill="currentColor" d="M0 0Q-92-98 0-230Q84-92 0 0" />
      <path d="M0 0V-212" stroke="#c6c798" strokeWidth="2" />
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          transform={`translate(0 ${-18 - i * 14}) scale(${Math.sin((i + 2) * 0.21)} 1)`}
          d="M-39-38L0 0L36-38"
          stroke="#c6c798"
          opacity=".68"
          fill="none"
        />
      ))}
    </g>
  );
}

function Gourami() {
  return (
    <g stroke="#432f21" strokeWidth="3" strokeLinejoin="round">
      <path
        fill="#ba723b"
        d="M-119-46Q-47-141 143-84L100-32M-75 51Q26 122 142 76L109 32M111 2Q174-37 212-55Q195 1 212 55Q156 32 111 2"
      />
      <path
        fill="none"
        strokeWidth="2"
        d="M-82-67l67-26m-34 27 72-27m-34 30 67-28M9 68l54 19M36 61l57 19M131 0l69-42M135 0l63-23M131 0h69M135 0l63 23M131 0l69 42"
      />
      <path
        fill="currentColor"
        d="M-211-3Q-112-119 58-57Q104-38 149-13V14Q106 33 58 57Q-108 118-211 10L-192 5Z"
      />
      <path
        fill="#e6ae65"
        d="M-185 18Q-13 107 137 7Q-27 137-185 18"
        stroke="none"
      />
      <path
        fill="none"
        d="M-122-55Q-62-19-114 50M-111-52Q-52-20-103 51M-196 6l36-2"
      />
      <circle cx="-152" cy="-17" r="13" fill="#f9dc95" />
      <circle cx="-154" cy="-17" r="7" fill="#392e22" />
      <g fill="none" strokeWidth="2" opacity=".8">
        {Array.from({ length: 12 }, (_, i) => {
          const count = i < 8 ? 6 : 4 - Math.floor((i - 8) / 2);
          return (
            <g key={i} transform={`translate(${i * 17 - 81} ${-count * 8})`}>
              {Array.from({ length: count }, (_, j) => (
                <path key={j} d={`M0 ${j * 16}q22 8 0 16`} />
              ))}
            </g>
          );
        })}
      </g>
      <path fill="#c17f42" d="M-94 12Q-55 4-10 32Q-52 55-94 12Z" />
    </g>
  );
}

function Soup() {
  return (
    <g>
      <ellipse rx="223" ry="83" cy="94" fill="#513928" opacity=".3" />
      <path
        d="M-225-24Q-175 177 0 166Q175 177 225-24Z"
        fill="#f6e6c6"
        stroke="#745536"
        strokeWidth="5"
      />
      <path
        d="M-211 22Q0 210 211 22"
        stroke="#9f6036"
        strokeWidth="12"
        fill="none"
      />
      <ellipse
        rx="221"
        ry="97"
        cy="-24"
        fill="#cf8d39"
        stroke="#fff1d8"
        strokeWidth="16"
      />
      <g color="#f3d18a" transform="translate(0 -27) scale(.82) rotate(-6)">
        <Gourami />
      </g>
      {[-1, 0, 1].map((n) => (
        <g key={n} transform={`translate(${n * 78} ${20 + n * 3})`}>
          <path d="M-34 2Q-7-33 21 4Q-7 28-34 2" fill="#496337" />
          <circle cx="25" cy="3" r="12" fill="#bc4725" />
          <path
            d="M-20-163q-20 18 0 35t0 30"
            fill="none"
            stroke="#ffefc8"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  );
}

function Pepes() {
  return (
    <g transform="rotate(-10)">
      <ellipse rx="242" ry="92" cy="56" fill="#293d30" />
      <path
        d="M-215-98L-108-58L95-58L232-96L206 58L79 112L-112 108L-225 67Z"
        fill="#849553"
        stroke="#344f32"
        strokeWidth="5"
      />
      <path
        d="M-225 67L-112 21L118 10L206 58L79 112L-112 108Z"
        fill="#637d42"
      />
      <path
        d="M-215-98L-112 24L-225 67ZM232-96L118 10L206 58Z"
        fill="#adb362"
      />
      <path
        d="M-180-108L-167 22M205-107L164 18"
        stroke="#e9c582"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M-118-18Q-82-87 102-27L138 9Q100 57-93 42Z"
        fill="#d59532"
        stroke="#8e512a"
        strokeWidth="4"
      />
      {[-2, -1, 0, 1, 2].map((i) => (
        <path
          key={i}
          transform={`translate(${i * 41} ${(i % 2) * 15})`}
          d="M-16-18Q-12 9 22 13Q-5 25-16-18Z"
          fill="#ab3924"
        />
      ))}
    </g>
  );
}

export function Dish({ variant = 0 }: { variant?: number }) {
  return (
    <svg aria-hidden="true" className="scene" viewBox="0 0 640 440">
      <g transform="translate(323 222)">
        <circle r="196" fill="#dfc289" />
        <circle r="184" fill="none" stroke="#f8ebc7" strokeWidth="2" />
        {variant === 2 ? (
          <Soup />
        ) : (
          <>
            {" "}
            <g
              color="#536d50"
              transform="translate(80 64) rotate(39) scale(1.55)"
            >
              <Leaf />
            </g>
            <g
              color="#768254"
              transform="translate(-70 55) rotate(-47) scale(1.48)"
            >
              <Leaf />
            </g>
            <ellipse rx="275" ry="134" cy="58" fill="#16291d" opacity=".55" />
            <ellipse
              rx="279"
              ry="135"
              cy="45"
              fill="#ac7948"
              stroke="#6b482f"
              strokeWidth="4"
            />
            <ellipse
              rx="272"
              ry="127"
              cy="39"
              fill={variant === 1 ? "#ae582b" : "#405c40"}
              stroke="#f2d29c"
              strokeWidth="8"
            />
            {variant === 3 ? (
              <Pepes />
            ) : (
              <>
                <g
                  transform="translate(-72 107) rotate(-86) scale(.96)"
                  color="#839257"
                >
                  <Leaf />
                </g>
                <g
                  transform="translate(30 120) rotate(88) scale(1)"
                  color="#738750"
                >
                  <Leaf />
                </g>
                <g
                  transform={
                    variant === 1
                      ? "translate(0 23) scale(-1 1) rotate(-9)"
                      : "translate(-10 35) rotate(-7)"
                  }
                  color={variant === 1 ? "#c56632" : "#d38a42"}
                >
                  <Gourami />
                </g>
                {[-1, 0, 1].map((i) => (
                  <g
                    key={i}
                    transform={`translate(${115 + i * 35} ${112 - i * 9})`}
                  >
                    <circle
                      r="28"
                      fill="#a5aa63"
                      stroke="#465e34"
                      strokeWidth="4"
                    />
                    <circle r="22" fill="#e1e3a1" />
                    {[0, 120, 240].map((a) => (
                      <path
                        key={a}
                        transform={`rotate(${a})`}
                        d="M0-3L-7-16L6-16Z"
                        fill="#abb266"
                      />
                    ))}
                  </g>
                ))}
                <g transform="translate(-150 109)">
                  <circle r="35" fill="#efdf8b" />
                  {Array.from({ length: 8 }, (_, i) => (
                    <path
                      key={i}
                      transform={`rotate(${45 * i})`}
                      fill="#9aab4d"
                      d="M0-3L-10-27Q0-31 10-27Z"
                    />
                  ))}
                </g>
                {[0, 1, 2, 3, 4].map((i) => (
                  <path
                    key={i}
                    transform={`translate(${i * 32 - 83} ${variant === 0 ? 122 - (i % 2) * 12 : (i % 2) * 22 + 8}) rotate(${-27 + i * 32})`}
                    d="M-25 0Q-10 6 17-7Q28 1 14 6Q-10 12-25 0"
                    fill="#a73b24"
                    stroke="#ec9865"
                    strokeWidth="2"
                  />
                ))}
              </>
            )}
          </>
        )}
      </g>
    </svg>
  );
}
