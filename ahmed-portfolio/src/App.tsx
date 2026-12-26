import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { Portfolio } from "./types";

import { Admin } from "./Admin";
import { OwnerAccess } from "./OwnerAccess";
import googleCertPdf from "./assets/google-ai-certificate.pdf";
import googleCertPreview from "./assets/google-ai-certificate.jpg";
import microsoftCertPdf from "./assets/microsoft-azure-training-certificate.pdf";
import microsoftCertPreview from "./assets/microsoft-azure-training-certificate.jpg";

type Project = Portfolio["projects"][number];

const ROLES = [
  "a Full-Stack Developer",
  "an Agentic AI Developer",
  "a Blockchain Developer",
];

/**
 * Section-specific animated background motifs — a different, related
 * animation behind each part of the page instead of one watermark
 * everywhere. Hero keeps the approved Agentic AI agent-nodes animation.
 * All layers are decorative: aria-hidden, pointer-events none, subtle.
 */
const SEC_SVG = {
  viewBox: "0 0 1200 800",
  preserveAspectRatio: "xMidYMid slice",
  className: "pf-wm-svg",
  "aria-hidden": true as const,
  focusable: false as const,
};

function SecBg({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`pf-sec-bg ${className}`} aria-hidden="true">
      {children}
    </div>
  );
}

/** Hero / name area — Agentic AI: an agent hub with orbiting, connecting nodes. */
function HeroAgenticBg() {
  const nodes: Array<[number, number, number]> = [
    [220, 160, 22],
    [980, 150, 26],
    [180, 620, 26],
    [1010, 630, 22],
    [600, 105, 18],
    [600, 695, 18],
    [330, 400, 14],
    [875, 400, 14],
  ];
  return (
    <svg {...SEC_SVG}>
      {nodes.map(([x, y]) => (
        <line
          key={`l-${x}-${y}`}
          x1="600"
          y1="400"
          x2={x}
          y2={y}
          className="pf-wm-line pf-wm-dash"
        />
      ))}
      <line
        x1="220"
        y1="160"
        x2="600"
        y2="105"
        className="pf-wm-line2 pf-wm-dash"
      />
      <line
        x1="980"
        y1="150"
        x2="600"
        y2="105"
        className="pf-wm-line2 pf-wm-dash"
      />
      <line
        x1="180"
        y1="620"
        x2="600"
        y2="695"
        className="pf-wm-line2 pf-wm-dash"
      />
      <line
        x1="1010"
        y1="630"
        x2="600"
        y2="695"
        className="pf-wm-line2 pf-wm-dash"
      />
      <g className="pf-wm-orbit">
        <circle
          cx="600"
          cy="400"
          r="215"
          className="pf-wm-line pf-wm-orbit-ring"
        />
        <circle cx="815" cy="400" r="9" className="pf-wm-dot" />
        <circle cx="492" cy="586" r="7" className="pf-wm-dot2" />
        <circle cx="492" cy="214" r="7" className="pf-wm-dot2" />
      </g>
      <g className="pf-wm-orbit-rev">
        <circle
          cx="600"
          cy="400"
          r="140"
          className="pf-wm-line2 pf-wm-orbit-ring"
        />
        <circle cx="600" cy="260" r="6" className="pf-wm-dot2" />
        <circle cx="600" cy="540" r="6" className="pf-wm-dot" />
      </g>
      {nodes.map(([x, y, r], i) => (
        <g key={`n-${x}-${y}`}>
          <circle
            cx={x}
            cy={y}
            r={r}
            className={
              i % 2 ? "pf-wm-node2 pf-wm-breathe" : "pf-wm-node pf-wm-breathe"
            }
            style={{ animationDelay: `${i * 0.45}s` }}
          />
          <circle cx={x} cy={y} r="4.5" className="pf-wm-dot" />
          <circle
            cx={(600 + x) / 2}
            cy={(400 + y) / 2}
            r="5"
            className="pf-wm-dot2 pf-wm-signal"
            style={{ animationDelay: `${i * 0.6}s` }}
          />
        </g>
      ))}
      <circle cx="600" cy="400" r="52" className="pf-wm-line pf-wm-hub-ring" />
      <circle cx="600" cy="400" r="36" className="pf-wm-node pf-wm-breathe" />
      <circle cx="600" cy="400" r="13" className="pf-wm-dot" />
    </svg>
  );
}

/** About — profile outline inside a code window, lines typing themselves. */
function AboutBg() {
  return (
    <svg {...SEC_SVG}>
      <text
        x="1050"
        y="300"
        textAnchor="middle"
        className="pf-wm-code"
        style={{ fontSize: 190 }}
      >
        {"</>"}
      </text>
      <g className="pf-wm-bob">
        <rect
          x="790"
          y="330"
          width="330"
          height="300"
          rx="18"
          className="pf-wm-block"
        />
        <line
          x1="790"
          y1="386"
          x2="1120"
          y2="386"
          className="pf-wm-line pf-wm-faint"
        />
        <circle cx="824" cy="358" r="7" className="pf-wm-dot" />
        <circle cx="852" cy="358" r="7" className="pf-wm-dot2" />
        <circle cx="880" cy="358" r="7" className="pf-wm-dot" />
        <circle cx="888" cy="478" r="42" className="pf-wm-node pf-wm-breathe" />
        <path d="M818 596 a70 52 0 0 1 140 0" className="pf-wm-line" />
        {[440, 482, 524, 566].map((y, i) => (
          <rect
            key={y}
            x="972"
            y={y}
            width={i % 2 ? 92 : 118}
            height="13"
            rx="6"
            className={
              i % 2 ? "pf-wm-fill2 pf-type-line" : "pf-wm-fill pf-type-line"
            }
            style={{ animationDelay: `${i * 0.7}s` }}
          />
        ))}
        <rect
          x="972"
          y="596"
          width="10"
          height="22"
          className="pf-wm-fill anim-blink"
        />
      </g>
      <circle
        cx="150"
        cy="150"
        r="60"
        className="pf-wm-line2 pf-wm-orbit-ring pf-wm-rotate-slow"
      />
      <circle cx="150" cy="150" r="7" className="pf-wm-dot2 pf-wm-signal" />
      <path
        d="M60 660 q60 -46 120 0 t120 0 t120 0"
        className="pf-wm-line2 pf-wm-dash pf-wm-faint"
      />
    </svg>
  );
}

/** Fields — one motif per field card: stack layers, agent nodes, linked blocks. */
function FieldMotif({ index }: { index: number }) {
  const props = {
    viewBox: "0 0 400 340",
    preserveAspectRatio: "xMidYMid slice",
    className: "pf-wm-svg",
    "aria-hidden": true as const,
    focusable: false as const,
  };
  return (
    <div className="pf-field-motif" aria-hidden="true">
      {index === 0 ? (
        <svg {...props}>
          <text
            x="330"
            y="120"
            textAnchor="middle"
            className="pf-wm-code"
            style={{ fontSize: 120 }}
          >
            {"</>"}
          </text>
          {[
            { y: 150, cls: "pf-wm-layer" },
            { y: 215, cls: "pf-wm-layer2" },
            { y: 280, cls: "pf-wm-layer" },
          ].map((l, i) => (
            <g
              key={l.y}
              className="pf-wm-bob"
              style={{ animationDelay: `${i * 0.8}s` }}
            >
              <polygon
                points={`215,${l.y - 52} 360,${l.y} 215,${l.y + 52} 70,${l.y}`}
                className={l.cls}
              />
            </g>
          ))}
          <line
            x1="215"
            y1="150"
            x2="215"
            y2="280"
            className="pf-wm-line pf-wm-dash"
          />
          <circle cx="215" cy="150" r="6" className="pf-wm-dot pf-motif-drop" />
          <circle cx="70" cy="215" r="5" className="pf-wm-node" />
          <circle cx="360" cy="215" r="5" className="pf-wm-node2" />
        </svg>
      ) : index === 1 ? (
        <svg {...props}>
          {(
            [
              [70, 70],
              [335, 60],
              [60, 285],
              [345, 290],
              [205, 42],
            ] as Array<[number, number]>
          ).map(([x, y]) => (
            <line
              key={`${x}-${y}`}
              x1="205"
              y1="175"
              x2={x}
              y2={y}
              className="pf-wm-line pf-wm-dash"
            />
          ))}
          <g className="pf-wm-orbit">
            <circle
              cx="205"
              cy="175"
              r="92"
              className="pf-wm-line pf-wm-orbit-ring"
            />
            <circle cx="297" cy="175" r="7" className="pf-wm-dot" />
            <circle cx="159" cy="255" r="6" className="pf-wm-dot2" />
          </g>
          {(
            [
              [70, 70, 17],
              [335, 60, 20],
              [60, 285, 20],
              [345, 290, 17],
              [205, 42, 13],
            ] as Array<[number, number, number]>
          ).map(([x, y, r], i) => (
            <g key={`n-${x}-${y}`}>
              <circle
                cx={x}
                cy={y}
                r={r}
                className={
                  i % 2
                    ? "pf-wm-node2 pf-wm-breathe"
                    : "pf-wm-node pf-wm-breathe"
                }
                style={{ animationDelay: `${i * 0.5}s` }}
              />
              <circle cx={x} cy={y} r="4" className="pf-wm-dot" />
            </g>
          ))}
          <circle
            cx="205"
            cy="175"
            r="34"
            className="pf-wm-line pf-wm-hub-ring"
          />
          <circle
            cx="205"
            cy="175"
            r="23"
            className="pf-wm-node pf-wm-breathe"
          />
          <circle cx="205" cy="175" r="8" className="pf-wm-dot" />
        </svg>
      ) : (
        <svg {...props}>
          <polygon
            points="205,40 320,108 320,242 205,310 90,242 90,108"
            className="pf-wm-line pf-wm-faint pf-wm-rotate-slow"
          />
          {(
            [
              [36, 52],
              [150, 140],
              [264, 228],
            ] as Array<[number, number]>
          ).map(([x, y], i) => (
            <g
              key={`${x}-${y}`}
              className="pf-wm-bob"
              style={{ animationDelay: `${i * 0.7}s` }}
            >
              <rect
                x={x}
                y={y}
                width="104"
                height="66"
                rx="10"
                className={i % 2 ? "pf-wm-block2" : "pf-wm-block"}
              />
              <rect
                x={x + 13}
                y={y + 13}
                width="17"
                height="17"
                rx="4"
                className="pf-wm-line"
              />
              <line
                x1={x + 40}
                y1={y + 22}
                x2={x + 90}
                y2={y + 22}
                className="pf-wm-line pf-wm-faint"
              />
              <line
                x1={x + 14}
                y1={y + 45}
                x2={x + 76}
                y2={y + 45}
                className="pf-wm-line2 pf-wm-faint"
              />
            </g>
          ))}
          <line
            x1="140"
            y1="118"
            x2="150"
            y2="140"
            className="pf-wm-line pf-wm-dash"
          />
          <line
            x1="254"
            y1="206"
            x2="264"
            y2="228"
            className="pf-wm-line pf-wm-dash"
          />
          <circle cx="88" cy="85" r="6" className="pf-wm-dot pf-motif-chain" />
        </svg>
      )}
    </div>
  );
}

/** Projects — blueprint grid, floating project windows, a git branch line. */
function ProjectsBg() {
  const windows: Array<[number, number, number, number, number]> = [
    [60, 90, 300, 210, 0],
    [860, 70, 300, 210, 1.1],
    [90, 500, 270, 190, 0.6],
    [880, 510, 270, 190, 1.7],
  ];
  return (
    <svg {...SEC_SVG}>
      <defs>
        <pattern
          id="pf-blueprint"
          width="44"
          height="44"
          patternUnits="userSpaceOnUse"
        >
          <path d="M44 0H0V44" className="pf-wm-line2 pf-wm-faint" />
        </pattern>
      </defs>
      <rect
        x="0"
        y="0"
        width="1200"
        height="800"
        fill="url(#pf-blueprint)"
        opacity=".5"
      />
      {windows.map(([x, y, w, h, d], i) => (
        <g
          key={`${x}-${y}`}
          className="pf-wm-bob"
          style={{ animationDelay: `${d}s` }}
        >
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            rx="14"
            className={i % 2 ? "pf-wm-block2" : "pf-wm-block"}
          />
          <line
            x1={x}
            y1={y + 38}
            x2={x + w}
            y2={y + 38}
            className="pf-wm-line pf-wm-faint"
          />
          <circle cx={x + 24} cy={y + 19} r="6" className="pf-wm-dot" />
          <circle cx={x + 48} cy={y + 19} r="6" className="pf-wm-dot2" />
          <rect
            x={x + 24}
            y={y + 58}
            width={w - 48}
            height={h - 118}
            rx="8"
            className="pf-wm-line2 pf-wm-faint"
          />
          <path
            d={`M${x + 24} ${y + h - 60} l${(w - 48) * 0.34} ${-(h - 150)} l${(w - 48) * 0.26} ${(h - 150) * 0.55} l${(w - 48) * 0.4} ${-(h - 150) * 0.8}`}
            className="pf-wm-line pf-wm-faint"
          />
          <line
            x1={x + 24}
            y1={y + h - 34}
            x2={x + w * 0.62}
            y2={y + h - 34}
            className="pf-wm-line pf-wm-faint"
          />
        </g>
      ))}
      <path d="M600 60 V740" className="pf-wm-line pf-wm-dash" />
      <path
        d="M600 240 C 600 330, 470 330, 470 420 V560 C 470 640, 600 640, 600 700"
        className="pf-wm-line2 pf-wm-dash"
      />
      {[120, 240, 470, 700].map((y, i) => (
        <g key={y}>
          <circle
            cx="600"
            cy={y}
            r="13"
            className={
              i % 2 ? "pf-wm-node2 pf-wm-breathe" : "pf-wm-node pf-wm-breathe"
            }
            style={{ animationDelay: `${i * 0.55}s` }}
          />
          <circle cx="600" cy={y} r="4.5" className="pf-wm-dot" />
        </g>
      ))}
      <circle cx="470" cy="470" r="11" className="pf-wm-node2 pf-wm-breathe" />
      <circle cx="600" cy="60" r="6" className="pf-wm-dot pf-git-run" />
    </svg>
  );
}

/** More Builds — a commit graph: branches splitting, merging, dots travelling. */
function BuildsBg() {
  return (
    <svg {...SEC_SVG}>
      <path d="M980 40 V760" className="pf-wm-line pf-wm-dash" />
      <path
        d="M980 180 C 980 260, 1080 260, 1080 340 V470 C 1080 550, 980 550, 980 620"
        className="pf-wm-line2 pf-wm-dash"
      />
      <path
        d="M980 300 C 980 370, 880 370, 880 450 V560 C 880 630, 980 630, 980 690"
        className="pf-wm-line pf-wm-dash pf-wm-faint"
      />
      {[90, 180, 300, 470, 620, 720].map((y, i) => (
        <g key={y}>
          <circle
            cx="980"
            cy={y}
            r="12"
            className={
              i % 2 ? "pf-wm-node2 pf-wm-breathe" : "pf-wm-node pf-wm-breathe"
            }
            style={{ animationDelay: `${i * 0.5}s` }}
          />
          <circle cx="980" cy={y} r="4" className="pf-wm-dot" />
          <line
            x1="1010"
            y1={y}
            x2={1010 + (i % 3) * 34 + 60}
            y2={y}
            className="pf-wm-line2 pf-wm-faint"
          />
        </g>
      ))}
      <circle cx="1080" cy="405" r="10" className="pf-wm-node2 pf-wm-breathe" />
      <circle cx="880" cy="505" r="10" className="pf-wm-node pf-wm-breathe" />
      <circle cx="980" cy="40" r="6" className="pf-wm-dot pf-git-run" />
      <g className="pf-wm-bob" style={{ animationDelay: "0.9s" }}>
        <rect
          x="70"
          y="600"
          width="230"
          height="120"
          rx="12"
          className="pf-wm-block"
        />
        <line
          x1="70"
          y1="634"
          x2="300"
          y2="634"
          className="pf-wm-line pf-wm-faint"
        />
        <circle cx="94" cy="617" r="5" className="pf-wm-dot" />
        <circle cx="116" cy="617" r="5" className="pf-wm-dot2" />
        <path
          d="M96 688 l26 -18 l-26 -18 M150 652 l-16 36 M176 652 l26 18 l-26 18"
          className="pf-wm-line"
        />
      </g>
      <circle
        cx="140"
        cy="140"
        r="70"
        className="pf-wm-line2 pf-wm-orbit-ring pf-wm-rotate-slow"
      />
      <circle cx="140" cy="140" r="6" className="pf-wm-dot2 pf-wm-signal" />
    </svg>
  );
}

/** Skills — code brackets, a turning gear, a constellation of skill nodes. */
function SkillsBg() {
  const nodes: Array<[number, number]> = [
    [120, 120],
    [300, 80],
    [470, 150],
    [210, 260],
    [420, 300],
    [90, 430],
    [300, 470],
    [520, 430],
  ];
  return (
    <svg {...SEC_SVG}>
      <text
        x="1055"
        y="430"
        textAnchor="middle"
        className="pf-wm-code"
        style={{ fontSize: 330 }}
      >
        {"{ }"}
      </text>
      {nodes.slice(0, -1).map(([x, y], i) => {
        const next = nodes[i + 1] ?? [x, y];
        return (
          <line
            key={`${x}-${y}`}
            x1={x}
            y1={y}
            x2={next[0]}
            y2={next[1]}
            className="pf-wm-line pf-wm-dash pf-wm-faint"
          />
        );
      })}
      <line
        x1="210"
        y1="260"
        x2="300"
        y2="470"
        className="pf-wm-line2 pf-wm-dash pf-wm-faint"
      />
      <line
        x1="470"
        y1="150"
        x2="520"
        y2="430"
        className="pf-wm-line2 pf-wm-dash pf-wm-faint"
      />
      {nodes.map(([x, y], i) => (
        <g key={`s-${x}-${y}`}>
          <circle
            cx={x}
            cy={y}
            r={i % 3 === 0 ? 17 : 12}
            className={
              i % 2 ? "pf-wm-node2 pf-wm-breathe" : "pf-wm-node pf-wm-breathe"
            }
            style={{ animationDelay: `${i * 0.4}s` }}
          />
          <circle cx={x} cy={y} r="4" className="pf-wm-dot" />
        </g>
      ))}
      <g className="pf-gear">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <rect
            key={deg}
            x="988"
            y="540"
            width="24"
            height="42"
            rx="7"
            className="pf-wm-block"
            transform={`rotate(${deg} 1000 640)`}
          />
        ))}
        <circle cx="1000" cy="640" r="72" className="pf-wm-node" />
        <circle cx="1000" cy="640" r="30" className="pf-wm-line" />
      </g>
      <g className="pf-gear-rev">
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <rect
            key={deg}
            x="838"
            y="612"
            width="17"
            height="30"
            rx="5"
            className="pf-wm-block2"
            transform={`rotate(${deg} 846 678)`}
          />
        ))}
        <circle cx="846" cy="678" r="48" className="pf-wm-node2" />
        <circle cx="846" cy="678" r="19" className="pf-wm-line2" />
      </g>
      {[560, 620, 680].map((y, i) => (
        <rect
          key={y}
          x="90"
          y={y}
          width={[300, 220, 260][i]}
          height="15"
          rx="7"
          className={
            i % 2 ? "pf-wm-fill2 pf-type-line" : "pf-wm-fill pf-type-line"
          }
          style={{ animationDelay: `${i * 0.8}s` }}
        />
      ))}
    </svg>
  );
}

/** Experience — a timeline with pulsing milestones and a heartbeat pulse line. */
function ExperienceBg() {
  return (
    <svg {...SEC_SVG}>
      <path d="M70 640 H1130" className="pf-wm-line pf-wm-dash" />
      {[170, 420, 670, 920].map((x, i) => (
        <g key={x}>
          <line
            x1={x}
            y1="640"
            x2={x}
            y2={i % 2 ? 520 : 470}
            className="pf-wm-line2 pf-wm-faint"
          />
          <circle
            cx={x}
            cy="640"
            r="15"
            className={
              i % 2 ? "pf-wm-node2 pf-wm-breathe" : "pf-wm-node pf-wm-breathe"
            }
            style={{ animationDelay: `${i * 0.6}s` }}
          />
          <circle cx={x} cy="640" r="5" className="pf-wm-dot" />
          <circle cx={x} cy={i % 2 ? 520 : 470} r="8" className="pf-wm-node2" />
        </g>
      ))}
      <circle cx="70" cy="640" r="6" className="pf-wm-dot pf-timeline-run" />
      <path
        d="M70 220 H380 L430 130 L500 310 L545 220 H760 L805 150 L865 285 L900 220 H1130"
        className="pf-wm-line pf-pulse-line"
      />
      <circle
        cx="1030"
        cy="150"
        r="64"
        className="pf-wm-line2 pf-wm-orbit-ring pf-wm-rotate-slow"
      />
      <path d="M1030 112 V150 L1062 168" className="pf-wm-line2" />
      <circle
        cx="140"
        cy="120"
        r="44"
        className="pf-wm-line pf-wm-orbit-ring pf-wm-rotate-slow"
      />
      <circle cx="140" cy="120" r="6" className="pf-wm-dot pf-wm-signal" />
    </svg>
  );
}

/** Education card — an open book under a floating graduation cap. */
function EducationMotif() {
  return (
    <div className="pf-field-motif" aria-hidden="true">
      <svg
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
        className="pf-wm-svg"
        aria-hidden="true"
        focusable={false}
      >
        <g className="pf-wm-bob">
          <polygon
            points="285,58 372,96 285,134 198,96"
            className="pf-wm-layer"
          />
          <path
            d="M238 114 v34 a47 20 0 0 0 94 0 v-34"
            className="pf-wm-line"
          />
          <line x1="372" y1="96" x2="372" y2="152" className="pf-wm-line2" />
          <circle cx="372" cy="160" r="7" className="pf-wm-dot2 pf-wm-signal" />
        </g>
        <path
          d="M285 226 C 240 202, 196 198, 158 212 V272 C 196 258, 240 262, 285 286 C 330 262, 374 258, 412 272 V212 C 374 198, 330 202, 285 226 Z"
          className="pf-wm-block"
          transform="translate(-58 0)"
        />
        <line
          x1="227"
          y1="226"
          x2="227"
          y2="286"
          className="pf-wm-line pf-wm-faint"
        />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <path
              d={`M${122 + i * 4} ${232 + i * 17} q48 -13 88 4`}
              className="pf-wm-line2 pf-wm-faint"
            />
            <path
              d={`M${244 + i * 2} ${236 + i * 17} q44 -15 86 -3`}
              className="pf-wm-line pf-wm-faint"
            />
          </g>
        ))}
        <circle
          cx="70"
          cy="80"
          r="34"
          className="pf-wm-line2 pf-wm-orbit-ring pf-wm-rotate-slow"
        />
        <circle cx="70" cy="80" r="5" className="pf-wm-dot pf-wm-signal" />
      </svg>
    </div>
  );
}

/** Contact — envelope, chat bubbles, signal waves, a paper plane on its path. */
function ContactBg() {
  return (
    <svg {...SEC_SVG}>
      <path
        d="M90 640 C 320 520, 430 690, 660 560 S 1010 330, 1105 405"
        className="pf-wm-line pf-wm-dash pf-wm-faint"
      />
      <g className="pf-plane">
        <path d="M0 0 L64 24 L22 34 L32 62 Z" className="pf-wm-node" />
        <path d="M22 34 L64 24" className="pf-wm-line" />
      </g>
      <g className="pf-wm-bob">
        <rect
          x="800"
          y="120"
          width="300"
          height="196"
          rx="16"
          className="pf-wm-block"
        />
        <path d="M800 140 L950 248 L1100 140" className="pf-wm-line" />
        <path
          d="M800 300 L918 212 M1100 300 L982 212"
          className="pf-wm-line2 pf-wm-faint"
        />
        <circle
          cx="950"
          cy="248"
          r="10"
          className="pf-wm-node2 pf-wm-breathe"
        />
      </g>
      <g className="pf-wm-bob" style={{ animationDelay: "1s" }}>
        <rect
          x="90"
          y="130"
          width="252"
          height="118"
          rx="26"
          className="pf-wm-block2"
        />
        <path d="M150 248 l-8 44 l52 -44" className="pf-wm-line2" />
        {[150, 216, 282].map((x, i) => (
          <circle
            key={x}
            cx={x}
            cy="189"
            r="13"
            className={
              i % 2 ? "pf-wm-dot2 pf-typing-dot" : "pf-wm-dot pf-typing-dot"
            }
            style={{ animationDelay: `${i * 0.35}s` }}
          />
        ))}
      </g>
      <g className="pf-wm-bob" style={{ animationDelay: "1.8s" }}>
        <rect
          x="180"
          y="360"
          width="190"
          height="92"
          rx="22"
          className="pf-wm-block"
        />
        <path d="M320 452 l10 38 l-48 -38" className="pf-wm-line" />
        {[228, 290].map((y, i) => (
          <line
            key={y}
            x1="212"
            y1={y + 118}
            x2={i ? 300 : 338}
            y2={y + 118}
            className="pf-wm-line pf-wm-faint"
          />
        ))}
      </g>
      {[46, 82, 118].map((r, i) => (
        <circle
          key={r}
          cx="950"
          cy="520"
          r={r}
          className="pf-wm-line pf-signal-ring"
          style={{ animationDelay: `${i * 0.9}s` }}
        />
      ))}
      <circle cx="950" cy="520" r="11" className="pf-wm-dot pf-wm-breathe" />
      <path
        d="M924 546 a37 37 0 0 1 52 0 M906 566 a62 62 0 0 1 88 0"
        className="pf-wm-line2 pf-wm-faint"
      />
    </svg>
  );
}

const MAIN_FIELDS = [
  {
    n: "01",
    name: "Full-Stack Development",
    line: "Complete web applications, front to back.",
    items: [
      "Python, JavaScript and React",
      "FastAPI and REST APIs",
      "Backend and frontend development",
      "Database integration",
      "Git and GitHub",
    ],
  },
  {
    n: "02",
    name: "Agentic AI Development",
    line: "AI agents that do useful, bounded work.",
    items: [
      "AI Agents and Automation",
      "Agent Workflows",
      "Prompt Engineering",
      "AI Integration",
      "AI-powered project analysis",
    ],
  },
  {
    n: "03",
    name: "Blockchain Development",
    line: "Smart contracts on Ethereum, tested properly.",
    items: [
      "Blockchain and Ethereum Fundamentals",
      "Solidity Smart Contracts",
      "ERC-20 and ERC-721",
      "Remix IDE and Foundry",
      "MetaMask and Sepolia Testnet",
      "Fund Me, Lottery and Multisig",
      "UUPS Proxy, call and delegatecall",
      "EIP-191, EIP-712 and EIP-3009",
    ],
  },
];

function Reveal({
  children,
  className = "",
  delay = 0,
  variant = "up",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: "up" | "left" | "right" | "scale" | "zoom";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            el.classList.add("is-in");
            io.disconnect();
          }
        }
      },
      { threshold: 0, rootMargin: "0px 0px 18% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      data-variant={variant}
      className={`reveal ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/** Rotating developer roles in the hero. */
function RoleRotator() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % ROLES.length), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <span aria-label={ROLES.join(", ")}>
      <span key={i} className="pf-role-word" aria-hidden="true">
        {ROLES[i]}
      </span>
      <span className="pf-role-caret" aria-hidden="true" />
    </span>
  );
}

/** Reading progress bar pinned to the header's bottom edge. */
function ScrollProgress() {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setPct(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div
      className="pf-progress"
      style={{ width: `${pct}%` }}
      aria-hidden="true"
    />
  );
}

/** A different hand-drawn 2D animation for every kind of project. */
export function ProjectAnim({ kind, title }: { kind: string; title: string }) {
  const common = {
    viewBox: "0 0 200 120",
    className: "pf-anim",
    role: "img" as const,
    "aria-label": `${title} illustration`,
  };
  switch (kind) {
    case "traffic":
      return (
        <svg {...common}>
          <line x1="0" y1="84" x2="200" y2="84" className="stroke-dim" />
          <line x1="0" y1="96" x2="200" y2="96" className="stroke anim-dash" />
          <g className="anim-drive">
            <rect
              x="10"
              y="62"
              width="34"
              height="14"
              rx="4"
              className="fill-accent"
            />
            <rect
              x="18"
              y="54"
              width="18"
              height="10"
              rx="3"
              className="fill-accent"
              opacity=".65"
            />
            <circle cx="18" cy="79" r="4" className="fill-dim" />
            <circle cx="37" cy="79" r="4" className="fill-dim" />
          </g>
          <g className="anim-drive2" opacity=".55">
            <rect
              x="-20"
              y="98"
              width="26"
              height="10"
              rx="3"
              className="fill-dim"
            />
            <circle cx="-13" cy="110" r="3" className="fill-dim" />
            <circle cx="0" cy="110" r="3" className="fill-dim" />
          </g>
          <rect
            x="168"
            y="18"
            width="16"
            height="40"
            rx="4"
            className="stroke-dim"
          />
          <circle
            cx="176"
            cy="28"
            r="4.5"
            className="fill-accent anim-signal-a"
          />
          <circle cx="176" cy="48" r="4.5" className="fill-dim anim-signal-b" />
          <line x1="176" y1="58" x2="176" y2="84" className="stroke-dim" />
        </svg>
      );
    case "agent":
      return (
        <svg {...common}>
          <line
            x1="100"
            y1="60"
            x2="38"
            y2="28"
            className="stroke-dim anim-dash"
          />
          <line
            x1="100"
            y1="60"
            x2="164"
            y2="30"
            className="stroke-dim anim-dash"
          />
          <line
            x1="100"
            y1="60"
            x2="44"
            y2="94"
            className="stroke-dim anim-dash"
          />
          <line
            x1="100"
            y1="60"
            x2="160"
            y2="92"
            className="stroke-dim anim-dash"
          />
          <circle cx="100" cy="60" r="6" className="stroke anim-pulse" />
          <circle cx="100" cy="60" r="13" className="fill-accent" />
          <circle cx="96" cy="57" r="2" fill="#fff" opacity=".85" />
          <circle cx="104" cy="57" r="2" fill="#fff" opacity=".85" />
          <circle cx="38" cy="28" r="8" className="stroke" />
          <circle cx="164" cy="30" r="8" className="stroke" />
          <circle cx="44" cy="94" r="8" className="stroke" />
          <circle cx="160" cy="92" r="8" className="stroke" />
          <g className="anim-orbit">
            <circle cx="100" cy="16" r="4" className="fill-accent" />
          </g>
        </svg>
      );
    case "loop":
      return (
        <svg {...common}>
          <g className="anim-spin">
            <path d="M100 22 a38 38 0 1 1 -27 11" className="stroke" />
            <path d="M66 22 l7 13 l-15 1 z" className="fill-accent" />
            <path
              d="M100 98 a38 38 0 0 1 27 -11"
              className="stroke"
              opacity=".45"
            />
          </g>
          <path
            d="M100 84 C84 70 84 48 100 36 C116 48 116 70 100 84 Z"
            className="stroke"
          />
          <path d="M100 84 L100 44" className="stroke-dim" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path
            d="M100 14 L140 28 V58 C140 84 122 98 100 108 C78 98 60 84 60 58 V28 Z"
            className="stroke"
          />
          <path d="M82 60 L95 73 L120 46" className="stroke" />
          <g className="anim-scan">
            <line
              x1="52"
              y1="60"
              x2="148"
              y2="60"
              className="stroke"
              opacity=".5"
            />
          </g>
        </svg>
      );
    case "chain":
      return (
        <svg {...common}>
          {[0, 1, 2].map((i) => (
            <g
              key={i}
              className="anim-block"
              style={{ animationDelay: `${i * 0.45}s` }}
            >
              <rect
                x={26 + i * 56}
                y={44 - (i % 2) * 12}
                width="42"
                height="42"
                rx="5"
                className="stroke"
              />
              <line
                x1={36 + i * 56}
                y1={58 - (i % 2) * 12}
                x2={58 + i * 56}
                y2={58 - (i % 2) * 12}
                className="stroke-dim"
              />
              <line
                x1={36 + i * 56}
                y1={68 - (i % 2) * 12}
                x2={50 + i * 56}
                y2={68 - (i % 2) * 12}
                className="stroke-dim"
              />
            </g>
          ))}
          <line x1="68" y1="62" x2="82" y2="56" className="stroke anim-dash" />
          <line
            x1="124"
            y1="56"
            x2="138"
            y2="62"
            className="stroke anim-dash"
          />
        </svg>
      );
    case "future":
      return (
        <svg {...common}>
          <rect
            x="34"
            y="20"
            width="132"
            height="80"
            rx="6"
            className="stroke-dim"
            strokeDasharray="6 6"
          />
          <g className="anim-spin" opacity=".8">
            <circle cx="100" cy="54" r="15" className="stroke" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <line
                key={deg}
                x1="100"
                y1="34"
                x2="100"
                y2="42"
                className="stroke"
                transform={`rotate(${deg} 100 54)`}
              />
            ))}
          </g>
          <rect
            x="92"
            y="86"
            width="16"
            height="4"
            className="fill-accent anim-blink"
          />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect
              key={i}
              x={34 + i * 20}
              y={34}
              width="9"
              height="58"
              rx="3"
              className={i % 2 ? "fill-dim anim-wave" : "fill-accent anim-wave"}
              style={{ animationDelay: `${i * 0.16}s` }}
            />
          ))}
        </svg>
      );
  }
}

function downloadGeneratedCv(data: Portfolio) {
  const p = data.profile;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const projects = data.projects
    .filter((x) => x.featured && x.category !== "Reserved")
    .map(
      (x) =>
        `<h3>${esc(x.title)} — ${esc(x.subtitle)}</h3><p>${esc(x.description)}</p>`,
    )
    .join("");
  const skills = data.skills.map((s) => esc(s.name)).join(" · ");
  const exp = data.experience
    .map(
      (e) =>
        `<h3>${esc(e.title)}${e.org ? ` — ${esc(e.org)}` : ""}</h3><p><em>${esc(e.period)}</em></p><ul>${e.bullets
          .split("\n")
          .filter(Boolean)
          .map((b) => `<li>${esc(b)}</li>`)
          .join("")}</ul>`,
    )
    .join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(p["name"] ?? "")} — CV</title>
<style>body{font-family:Georgia,serif;max-width:720px;margin:48px auto;padding:0 24px;color:#141310;line-height:1.55}
h1{margin-bottom:2px}h2{border-top:2px solid #141310;padding-top:14px;margin-top:28px;font-size:18px;letter-spacing:.06em;text-transform:uppercase}
h3{margin-bottom:2px}p{margin-top:4px}.sub{color:#555}</style></head><body>
<h1>${esc(p["name"] ?? "")}</h1><p class="sub">${esc(p["title"] ?? "")}</p>
<p>${esc(p["email"] ?? "")} · ${esc(p["github"] ?? "")}</p>
<h2>About</h2><p>${esc(p["about"] ?? "")}</p>
<h2>Selected Projects</h2>${projects}
<h2>Experience</h2>${exp}
<h2>Education</h2><p>${esc(p["educationTitle"] ?? "")} — ${esc(p["educationNote"] ?? "")}</p>
<h2>Skills</h2><p>${skills}</p>
</body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "Ahmed-Raza-Shaikh-CV.html";
  a.click();
  URL.revokeObjectURL(url);
}

function SectionHead({
  index,
  title,
  note,
}: {
  index: string;
  title: string;
  note?: string;
}) {
  return (
    <Reveal>
      <div className="pf-rule pt-5 mb-8 flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <span className="pf-mono text-sm pf-accent">{index}</span>
        <h2 className="pf-display text-3xl sm:text-4xl font-bold">{title}</h2>
        {note ? <span className="pf-dim text-sm">{note}</span> : null}
      </div>
    </Reveal>
  );
}

function githubLabel(link: string) {
  return `GitHub · ${link.replace("https://github.com/", "")} ↗`;
}

/** Size tier so the GitHub label always stays on one line. */
function githubTier(link: string) {
  const len = githubLabel(link).length;
  return len > 42 ? "is-xlong" : len > 32 ? "is-long" : "";
}

function ProjectCard({
  project,
  slotLabel,
  delay,
}: {
  project: Project;
  slotLabel: string;
  delay: number;
}) {
  const reserved = project.category === "Reserved";
  return (
    <Reveal delay={delay} variant="scale" className="h-full">
      <article className="pf-card pf-project-card h-full flex flex-col overflow-hidden">
        <div
          className="relative h-44 shrink-0"
          style={{ borderBottom: "1px solid var(--pf-soft)" }}
        >
          {project.imageUrl ? (
            <img
              src={project.imageUrl}
              alt={project.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full px-6 py-3">
              <ProjectAnim kind={project.animation} title={project.title} />
            </div>
          )}
          <span className="pf-mono absolute top-3 left-3 text-xs pf-dim">
            {slotLabel}
          </span>
          {reserved ? (
            <span className="pf-chip absolute top-3 right-3">Reserved</span>
          ) : null}
        </div>
        <div className="p-5 sm:p-6 flex flex-col gap-2 grow">
          <p className="pf-mono text-xs uppercase tracking-widest pf-accent">
            {project.category}
          </p>
          <h3 className="pf-display text-2xl font-bold leading-tight">
            {project.title}
          </h3>
          <p className="pf-dim font-medium">{project.subtitle}</p>
          <p className="text-[15px] leading-relaxed">{project.description}</p>
          {project.tags ? (
            <div className="pf-stagger mt-auto pt-3 flex flex-wrap gap-1.5">
              {project.tags.split(",").map((t) => (
                <span key={t.trim()} className="pf-chip">
                  {t.trim()}
                </span>
              ))}
            </div>
          ) : null}
          {project.link ? (
            <a
              href={project.link}
              target="_blank"
              rel="noreferrer"
              aria-label={`${project.title} on GitHub`}
              className={`pf-btn pf-github-pill ${githubTier(project.link)} self-start mt-3`}
            >
              {githubLabel(project.link)}
            </a>
          ) : null}
        </div>
      </article>
    </Reveal>
  );
}

function ContactForm() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const send = useMutation({
    mutationFn: () =>
      api.sendMessage({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      }),
    onSuccess: () => {
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
      setNotice("Message sent. Thank you — I will reply by email.");
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
    },
    onError: (e) =>
      setNotice(
        `Could not send: ${e instanceof Error ? e.message : "please try again."}`,
      ),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setNotice("Please fill in your name, email and message.");
      return;
    }
    setNotice("");
    send.mutate();
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="grid gap-1.5 text-sm font-medium">
          Your name
          <input
            aria-label="Your name"
            className="pf-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Your email
          <input
            aria-label="Your email"
            type="email"
            className="pf-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </label>
      </div>
      <label className="grid gap-1.5 text-sm font-medium">
        Subject <span className="pf-dim font-normal">(optional)</span>
        <input
          aria-label="Subject"
          className="pf-input"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Project, internship, collaboration…"
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Message
        <textarea
          aria-label="Message"
          className="pf-input"
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write your message…"
        />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          className="pf-btn pf-btn-solid"
          disabled={send.isPending}
        >
          {send.isPending ? "Sending…" : "Send message"}
        </button>
        {notice ? (
          <p role="status" className="text-sm pf-dim">
            {notice}
          </p>
        ) : null}
      </div>
    </form>
  );
}

/** Certificates — award seals with ribbons, laurel arcs and twinkling stars. */
function CertificatesBg() {
  const seals: Array<[number, number, number, number]> = [
    [170, 210, 86, 0],
    [1030, 190, 96, 1.2],
    [1055, 590, 72, 2.1],
    [150, 610, 66, 0.7],
  ];
  return (
    <svg {...SEC_SVG}>
      {seals.map(([x, y, r, d], i) => (
        <g
          key={`${x}-${y}`}
          className="pf-wm-bob"
          style={{ animationDelay: `${d}s` }}
        >
          <g
            className="pf-seal-spin"
            style={{ transformOrigin: `${x}px ${y}px` }}
          >
            {Array.from({ length: 12 }, (_, k) => (
              <circle
                key={k}
                cx={x + r * Math.cos((k * Math.PI) / 6)}
                cy={y + r * Math.sin((k * Math.PI) / 6)}
                r={r * 0.16}
                className={i % 2 ? "pf-wm-node2" : "pf-wm-node"}
              />
            ))}
          </g>
          <circle
            cx={x}
            cy={y}
            r={r * 0.92}
            className={i % 2 ? "pf-wm-block2" : "pf-wm-block"}
          />
          <circle
            cx={x}
            cy={y}
            r={r * 0.62}
            className="pf-wm-line pf-wm-orbit-ring"
          />
          <path
            d={`M${x} ${y - r * 0.38} l${r * 0.13} ${r * 0.27} l${r * 0.3} ${r * 0.04} l${-r * 0.22} ${r * 0.21} l${r * 0.05} ${r * 0.3} l${-r * 0.26} ${-r * 0.14} l${-r * 0.26} ${r * 0.14} l${r * 0.05} ${-r * 0.3} l${-r * 0.22} ${-r * 0.21} l${r * 0.3} ${-r * 0.04} Z`}
            className={
              i % 2 ? "pf-wm-fill2 pf-wm-breathe" : "pf-wm-fill pf-wm-breathe"
            }
          />
          <path
            d={`M${x - r * 0.34} ${y + r * 0.82} l${-r * 0.2} ${r * 0.72} l${r * 0.34} ${-r * 0.2} l${r * 0.2} ${r * 0.34} Z`}
            className="pf-wm-layer2"
          />
          <path
            d={`M${x + r * 0.34} ${y + r * 0.82} l${r * 0.2} ${r * 0.72} l${-r * 0.34} ${-r * 0.2} l${-r * 0.2} ${r * 0.34} Z`}
            className="pf-wm-layer"
          />
        </g>
      ))}
      {(
        [
          [430, 130],
          [600, 90],
          [770, 140],
          [500, 680],
          [700, 700],
          [600, 640],
        ] as Array<[number, number]>
      ).map(([x, y], i) => (
        <path
          key={`${x}-${y}`}
          d={`M${x} ${y - 16} l4.5 11.5 L${x + 16} ${y} l-11.5 4.5 L${x} ${y + 16} l-4.5 -11.5 L${x - 16} ${y} l11.5 -4.5 Z`}
          className={i % 2 ? "pf-wm-fill2 pf-twinkle" : "pf-wm-fill pf-twinkle"}
          style={{ animationDelay: `${i * 0.55}s` }}
        />
      ))}
      <path
        d="M330 740 a300 300 0 0 1 540 0"
        className="pf-wm-line2 pf-wm-dash pf-wm-faint"
      />
      <path
        d="M360 740 a262 262 0 0 1 480 0"
        className="pf-wm-line pf-wm-dash pf-wm-faint"
      />
    </svg>
  );
}

/** Remarks — floating quote marks, stars and speech lines. */
function RemarksBg() {
  const quotes: Array<[number, number, number, number]> = [
    [150, 190, 150, 0],
    [1020, 160, 190, 1.4],
    [1080, 620, 130, 2.2],
    [130, 640, 120, 0.8],
  ];
  return (
    <svg {...SEC_SVG}>
      {quotes.map(([x, y, size, d], i) => (
        <text
          key={`${x}-${y}`}
          x={x}
          y={y}
          textAnchor="middle"
          className={`pf-wm-code pf-quote-float ${i % 2 ? "pf-wm-code2" : ""}`}
          style={{ fontSize: size, animationDelay: `${d}s` }}
        >
          {"”"}
        </text>
      ))}
      {(
        [
          [380, 120],
          [520, 80],
          [660, 115],
          [800, 75],
          [450, 700],
          [620, 730],
          [790, 695],
        ] as Array<[number, number]>
      ).map(([x, y], i) => (
        <path
          key={`star-${x}-${y}`}
          d={`M${x} ${y - 20} l6 13 l14 2 l-10 10 l2.5 14 l-12.5 -7 l-12.5 7 l2.5 -14 l-10 -10 l14 -2 Z`}
          className={i % 2 ? "pf-wm-fill2 pf-twinkle" : "pf-wm-fill pf-twinkle"}
          style={{ animationDelay: `${i * 0.45}s` }}
        />
      ))}
      <g className="pf-wm-bob" style={{ animationDelay: "0.6s" }}>
        <rect
          x="430"
          y="300"
          width="340"
          height="150"
          rx="28"
          className="pf-wm-block"
        />
        <path d="M520 450 l-10 52 l66 -52" className="pf-wm-line" />
        {[348, 388, 420].map((y, i) => (
          <line
            key={y}
            x1="472"
            y1={y}
            x2={i === 2 ? 640 : 728}
            y2={y}
            className={
              i % 2 ? "pf-wm-line2 pf-wm-faint" : "pf-wm-line pf-wm-faint"
            }
          />
        ))}
      </g>
    </svg>
  );
}

function Stars({ rating }: { rating: number }) {
  if (rating <= 0) return null;
  return (
    <span className="pf-stars" aria-label={`${rating} out of 5 stars`}>
      {"★".repeat(rating)}
      <span className="pf-dim">{"★".repeat(5 - rating)}</span>
    </span>
  );
}

const CERT_ASSETS: Record<string, { pdf: string; preview: string }> = {
  "google-ai": { pdf: googleCertPdf, preview: googleCertPreview },
  "microsoft-azure-training": {
    pdf: microsoftCertPdf,
    preview: microsoftCertPreview,
  },
};

function CertificateCard({
  cert,
  delay,
}: {
  cert: Portfolio["certifications"][number];
  delay: number;
}) {
  const asset = CERT_ASSETS[cert.fileAsset];
  const pdfUrl = cert.fileUrl ?? asset?.pdf;
  const previewUrl = cert.previewUrl ?? asset?.preview;
  const courses = cert.detail
    .split("\n")
    .map((c) => c.trim())
    .filter(Boolean);
  return (
    <Reveal delay={delay} variant="scale" className="h-full">
      <article className="pf-card pf-cert-card h-full flex flex-col overflow-hidden">
        {previewUrl ? (
          <a
            href={pdfUrl ?? previewUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`View ${cert.title} certificate`}
            className="pf-cert-preview block"
          >
            <img
              src={previewUrl}
              alt={`${cert.title} certificate preview`}
              loading="lazy"
            />
            <span className="pf-cert-zoom pf-mono">View certificate ↗</span>
          </a>
        ) : null}
        <div className="p-5 sm:p-6 flex flex-col gap-2 grow">
          <p className="pf-mono text-xs uppercase tracking-widest pf-accent">
            {[cert.issuer, cert.dateLabel].filter(Boolean).join(" · ")}
          </p>
          <h3 className="pf-display text-2xl font-bold leading-tight">
            {cert.title}
          </h3>
          {cert.description ? (
            <p className="text-[15px] leading-relaxed">{cert.description}</p>
          ) : null}
          {courses.length > 0 ? (
            <div className="mt-2">
              <p className="pf-mono text-xs uppercase tracking-[.18em] pf-dim">
                {courses.length} courses
              </p>
              <ul className="pf-stagger mt-2 grid sm:grid-cols-2 gap-x-4 gap-y-1.5">
                {courses.map((c) => (
                  <li key={c} className="text-sm flex gap-2">
                    <span className="pf-accent">▸</span>
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="mt-auto pt-4 flex flex-wrap gap-2.5">
            {pdfUrl ? (
              <>
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="pf-btn pf-btn-solid"
                  style={{ padding: ".5rem .95rem" }}
                >
                  View PDF ↗
                </a>
                <a
                  href={pdfUrl}
                  download={cert.fileName || "certificate.pdf"}
                  className="pf-btn"
                  style={{ padding: ".5rem .95rem" }}
                >
                  Download
                </a>
              </>
            ) : null}
            {cert.link ? (
              <a
                href={cert.link}
                target="_blank"
                rel="noreferrer"
                className="pf-btn"
                style={{ padding: ".5rem .95rem" }}
              >
                Verify online ↗
              </a>
            ) : null}
          </div>
        </div>
      </article>
    </Reveal>
  );
}

function RemarkForm() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [remark, setRemark] = useState("");
  const [rating, setRating] = useState(0);
  const [website, setWebsite] = useState("");
  const [notice, setNotice] = useState("");
  const send = useMutation({
    mutationFn: () =>
      api.submitRemark({
        name: name.trim(),
        role: role.trim(),
        remark: remark.trim(),
        rating,
        website,
      }),
    onSuccess: () => {
      setName("");
      setRole("");
      setRemark("");
      setRating(0);
      setNotice(
        "Thank you! Your remark was sent and will appear here after Ahmed approves it.",
      );
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
    },
    onError: (e) =>
      setNotice(
        `Could not send: ${e instanceof Error ? e.message : "please try again."}`,
      ),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || remark.trim().length < 3) {
      setNotice("Please add your name and a short remark.");
      return;
    }
    setNotice("");
    send.mutate();
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="grid gap-1.5 text-sm font-medium">
          Your name
          <input
            aria-label="Your name for remark"
            className="pf-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Role / organisation{" "}
          <span className="pf-dim font-normal">(optional)</span>
          <input
            aria-label="Your role or organisation"
            className="pf-input"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Teacher, classmate, client…"
          />
        </label>
      </div>
      <label className="grid gap-1.5 text-sm font-medium">
        Your remark
        <textarea
          aria-label="Your remark"
          className="pf-input"
          rows={4}
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          placeholder="What did you think of Ahmed's work?"
        />
      </label>
      {/* Honeypot: hidden from people, filled by spam bots. */}
      <div className="pf-honeypot" aria-hidden="true">
        <label>
          Website
          <input
            aria-label="Website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div
          className="flex items-center gap-1"
          role="radiogroup"
          aria-label="Star rating (optional)"
        >
          <span className="text-sm font-medium mr-1">Rating</span>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              className={`pf-star-btn ${n <= rating ? "is-on" : ""}`}
              onClick={() => setRating(rating === n ? 0 : n)}
            >
              ★
            </button>
          ))}
        </div>
        <button
          type="submit"
          className="pf-btn pf-btn-solid"
          disabled={send.isPending}
        >
          {send.isPending ? "Sending…" : "Leave a remark"}
        </button>
      </div>
      {notice ? (
        <p role="status" className="text-sm pf-dim">
          {notice}
        </p>
      ) : null}
    </form>
  );
}

export function App() {
  // Single fixed Ocean Light theme — clear any saved design
  // preference from an earlier version.
  useEffect(() => {
    localStorage.removeItem("pf-design-v2");
  }, []);
  const [sessionToken, setSessionToken] = useState(
    () => sessionStorage.getItem("pf-owner-session") ?? "",
  );
  // Hidden owner access — no visible button or hint anywhere on the site.
  // Three ways in, all opening the same secured setup/login page:
  //   1. Open the site with #/owner-access in its address.
  //   2. Keyboard shortcut Ctrl+Alt+L (fallbacks Ctrl+Alt+Shift+L and
  //      Ctrl+Shift+L, for when Windows or another app claims the first).
  //   3. Click/tap the name in the nav 5 times within 3 seconds
  //      (works on mobile; ordinary single clicks just go to the top).
  const [ownerOpen, setOwnerOpen] = useState(
    () => window.location.hash === "#/owner-access",
  );
  useEffect(() => {
    const onHash = () =>
      setOwnerOpen(window.location.hash === "#/owner-access");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const openOwner = () => {
    setOwnerOpen(true);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  // Method 2: keyboard shortcuts. Ctrl+Alt+L is the main one, but on
  // Windows that exact combination can be claimed before the page ever
  // sees it — a desktop-shortcut hotkey or another app's global hotkey
  // eats it, and inside Muse the keys go to the surrounding app unless
  // the page itself was clicked first. So two fallbacks open the same
  // page: Ctrl+Alt+Shift+L (a different combination, so it slips past
  // a Ctrl+Alt+L hotkey) and Ctrl+Shift+L. Capture phase on window and
  // document so nothing on the page can swallow the shortcut first,
  // and no focus check: it works with focus on the body (after
  // clicking the page), the nav, or a form field — none of these
  // combinations is ever a typing combination.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      // Physical-key check: with Ctrl+Alt held, e.key varies by OS and
      // keyboard layout (AltGr-style combos can report another
      // character); e.code === "KeyL" is the L key itself everywhere.
      const isL = e.code === "KeyL" || e.key?.toLowerCase() === "l";
      if (!isL) return;
      // Right Alt is AltGr on many layouts: Windows reports it as
      // Ctrl+Alt, some browsers only via the AltGraph modifier state.
      // Shift is ignored on the Ctrl+Alt path, which is what makes
      // Ctrl+Alt+Shift+L work as the fallback.
      const altGraph = e.getModifierState?.("AltGraph") ?? false;
      const ctrlAlt = (e.ctrlKey && e.altKey) || altGraph;
      const ctrlShift = e.ctrlKey && e.shiftKey && !e.altKey;
      if (!ctrlAlt && !ctrlShift) return;
      e.preventDefault();
      e.stopPropagation();
      openOwner();
    };
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("keydown", onKey, true);
    };
    // openOwner only calls the stable setOwnerOpen + window.scrollTo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Method 3: 5 clicks/taps on the nav name within 3 seconds. Sliding
  // window: clicks older than 3 seconds drop out, so slow or spread-out
  // clicks reset instead of adding up; 1-4 clicks do nothing special.
  const nameClicks = useRef<number[]>([]);
  const handleNameClick = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    const now = Date.now();
    nameClicks.current = [
      ...nameClicks.current.filter((t) => now - t <= 3000),
      now,
    ];
    if (nameClicks.current.length >= 5) {
      nameClicks.current = [];
      // Stop the anchor jumping to #top on this click: the resulting
      // hash change would immediately close the owner page just opened.
      e.preventDefault();
      openOwner();
    }
  };
  const closeOwner = () => {
    setOwnerOpen(false);
    if (window.location.hash === "#/owner-access")
      window.location.hash = "#top";
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const query = useQuery({
    queryKey: ["portfolio", sessionToken],
    queryFn: () => api.getPortfolio({ sessionToken }),
  });
  const data = query.data;

  const handleAuthenticated = (token: string) => {
    sessionStorage.setItem("pf-owner-session", token);
    setSessionToken(token);
  };
  const handleLogout = () => {
    void api.ownerLogout({}).catch(() => undefined);
    sessionStorage.removeItem("pf-owner-session");
    setSessionToken("");
    closeOwner();
  };

  if (query.isPending) {
    return (
      <div className="pf">
        <main className="mx-auto max-w-5xl px-5 py-24">
          <p className="pf-mono pf-dim">Loading portfolio…</p>
        </main>
      </div>
    );
  }
  if (query.error || !data) {
    return (
      <div className="pf">
        <main className="mx-auto max-w-5xl px-5 py-24 grid gap-4">
          <h1 className="pf-display text-3xl font-bold">
            The portfolio could not be loaded.
          </h1>
          <p className="pf-dim">Please check your connection and try again.</p>
          <div>
            <button
              type="button"
              className="pf-btn pf-btn-solid"
              onClick={() => query.refetch()}
            >
              Try again
            </button>
          </div>
        </main>
      </div>
    );
  }

  const p = data.profile;
  const featured = data.projects
    .filter((x) => x.featured)
    .sort((a, b) => a.slot - b.slot)
    .slice(0, 6);
  const archive = data.projects.filter((x) => !x.featured);
  const skillGroups: Array<{ category: string; names: string[] }> = [];
  for (const s of data.skills) {
    const g = skillGroups.find((x) => x.category === s.category);
    if (g) g.names.push(s.name);
    else skillGroups.push({ category: s.category, names: [s.name] });
  }
  const qualities = (p["qualities"] ?? "")
    .split(",")
    .map((q) => q.trim())
    .filter(Boolean);

  return (
    <div className="pf">
      <div className="pf-orbs" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <header
        className="sticky top-0 z-30"
        style={{
          background: "color-mix(in srgb, var(--pf-bg) 72%, transparent)",
          backdropFilter: "blur(16px)",
          borderBottom: "1px solid var(--pf-soft)",
        }}
      >
        <ScrollProgress />
        <div className="mx-auto max-w-6xl px-5 py-3 flex items-center gap-4">
          <a
            href="#top"
            onClick={handleNameClick}
            className="pf-display font-bold text-lg leading-none no-underline"
            style={{
              color: "inherit",
              userSelect: "none",
              touchAction: "manipulation",
              WebkitTapHighlightColor: "transparent",
            }}
          >
            {p["name"]}
          </a>
          <nav
            className="pf-nav hidden md:flex gap-5 ml-6 pf-mono text-[13px]"
            aria-label="Sections"
          >
            {[
              ["#fields", "Fields"],
              ["#projects", "Projects"],
              ["#builds", "More Builds"],
              ["#skills", "Skills"],
              ["#experience", "Experience"],
              ["#certificates", "Certificates"],
              ["#remarks", "Remarks"],
              ["#contact", "Contact"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="no-underline pf-dim hover:opacity-70"
                style={{ color: "inherit" }}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {data.cv ? (
              <a
                className="pf-btn pf-btn-solid"
                style={{ padding: ".45rem .8rem" }}
                href={data.cv.url}
                download={data.cv.name}
              >
                Download CV
              </a>
            ) : (
              <button
                type="button"
                className="pf-btn pf-btn-solid"
                style={{ padding: ".45rem .8rem" }}
                onClick={() => downloadGeneratedCv(data)}
              >
                Download CV
              </button>
            )}
          </div>
        </div>
      </header>

      {ownerOpen ? (
        data.isOwner ? (
          <Admin
            data={data}
            sessionToken={sessionToken}
            onLogout={handleLogout}
            onSessionTokenChange={handleAuthenticated}
            onClose={closeOwner}
          />
        ) : (
          <OwnerAccess
            sessionToken={sessionToken}
            onAuthenticated={handleAuthenticated}
            onClose={closeOwner}
          />
        )
      ) : (
        <main id="top" className="mx-auto max-w-6xl px-5 pb-16">
          {/* HERO */}
          <section className="pf-sec pt-14 sm:pt-20 pb-10">
            <SecBg className="pf-sec-bg-hero">
              <HeroAgenticBg />
            </SecBg>
            <Reveal variant="left">
              <p
                className="inline-flex items-center gap-2.5 pf-chip"
                style={{ fontSize: ".78rem", padding: ".45rem .9rem" }}
              >
                <span className="pf-pulse-dot" aria-hidden="true" />
                Full-Stack · Agentic AI · Blockchain
              </p>
            </Reveal>
            <Reveal delay={80}>
              <h1
                className="pf-display pf-hero-name pf-grad-text mt-5"
                style={{ fontSize: "clamp(2.9rem, 10vw, 6.2rem)" }}
              >
                Ahmed Raza
                <br />
                Shaikh
              </h1>
            </Reveal>
            <Reveal delay={160} variant="left">
              <p className="pf-role-line pf-display mt-6 text-xl sm:text-3xl">
                I build as <RoleRotator />
              </p>
              <p className="pf-hero-sub mt-3 max-w-2xl text-lg leading-relaxed pf-dim">
                {p["title"]}
              </p>
              <div
                className="pf-hero-badges mt-6 flex flex-wrap gap-2.5"
                aria-hidden="true"
              >
                <span
                  className="pf-chip pf-float"
                  style={{ fontSize: ".8rem", padding: ".45rem .9rem" }}
                >
                  React · FastAPI
                </span>
                <span
                  className="pf-chip pf-float-2"
                  style={{ fontSize: ".8rem", padding: ".45rem .9rem" }}
                >
                  Agentic AI
                </span>
                <span
                  className="pf-chip pf-float-3"
                  style={{ fontSize: ".8rem", padding: ".45rem .9rem" }}
                >
                  Solidity · Foundry
                </span>
              </div>
            </Reveal>
            <Reveal delay={240}>
              <div className="pf-hero-cta mt-8 flex flex-wrap gap-3">
                <a href="#projects" className="pf-btn pf-btn-solid">
                  View selected projects
                </a>
                <a href="#contact" className="pf-btn">
                  Contact me
                </a>
                <a
                  href={p["github"]}
                  target="_blank"
                  rel="noreferrer"
                  className="pf-btn"
                >
                  GitHub ↗
                </a>
              </div>
            </Reveal>
            <Reveal delay={320}>
              <div
                className="mt-12 grid sm:grid-cols-3"
                style={{ borderTop: "1px solid var(--pf-soft)" }}
              >
                {MAIN_FIELDS.map((f) => (
                  <a
                    key={f.n}
                    href="#fields"
                    className="pf-field-link py-4 pr-4 pl-3 no-underline group"
                    style={{
                      color: "inherit",
                      borderBottom: "1px solid var(--pf-soft)",
                    }}
                  >
                    <span className="pf-mono text-xs pf-accent">{f.n}</span>
                    <span className="pf-display block text-xl font-bold mt-1 group-hover:underline underline-offset-4">
                      {f.name}
                    </span>
                    <span className="pf-dim text-sm">{f.line}</span>
                  </a>
                ))}
              </div>
            </Reveal>
          </section>

          {/* MARQUEE */}
          <div className="pf-marquee -mx-5 px-5" aria-hidden="true">
            <div className="pf-marquee-track pf-mono text-[13px] uppercase tracking-[.18em]">
              {[0, 1].map((copy) => (
                <span key={copy} className="flex gap-10 shrink-0">
                  {[
                    "Python",
                    "React",
                    "FastAPI",
                    "Agentic AI",
                    "Solidity",
                    "Foundry",
                    "Ethereum",
                    "Automation",
                    "REST APIs",
                    "Smart Contracts",
                  ].map((w) => (
                    <span key={w} className="flex items-center gap-10">
                      {w} <span className="pf-accent">✦</span>
                    </span>
                  ))}
                </span>
              ))}
            </div>
          </div>

          {/* ABOUT */}
          <section className="pf-sec pt-16">
            <SecBg>
              <AboutBg />
            </SecBg>
            <SectionHead index="01" title="About" />
            <div className="grid md:grid-cols-[1.4fr_1fr] gap-10">
              <Reveal variant="left">
                <p className="pf-display text-2xl leading-snug">{p["about"]}</p>
                <p className="mt-5 pf-dim leading-relaxed">
                  Currently in the second year of college and training in a
                  technical bootcamp since October 2026. Everything on this page
                  is work I can explain step by step — no inflated numbers, no
                  borrowed achievements.
                </p>
              </Reveal>
              <Reveal delay={120} variant="right">
                <h3 className="pf-mono text-xs uppercase tracking-[.2em] pf-dim mb-3">
                  How I work
                </h3>
                <ul className="pf-stagger grid grid-cols-2 gap-x-4 gap-y-2">
                  {qualities.map((q) => (
                    <li key={q} className="text-[15px] flex gap-2">
                      <span className="pf-accent">—</span>
                      {q}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </section>

          {/* FIELDS */}
          <section id="fields" className="pt-20 scroll-mt-24">
            <SectionHead
              index="02"
              title="Three Main Fields"
              note="What I am building skill in, in depth"
            />
            <div className="grid md:grid-cols-3 gap-5">
              {MAIN_FIELDS.map((f, i) => (
                <Reveal
                  key={f.n}
                  delay={i * 130}
                  variant="zoom"
                  className="h-full"
                >
                  <article className="pf-card pf-motif-card h-full p-6">
                    <FieldMotif index={i} />
                    <span className="pf-mono text-sm pf-accent">{f.n}</span>
                    <h3 className="pf-display text-2xl font-bold mt-2 leading-tight">
                      {f.name}
                    </h3>
                    <p className="pf-dim mt-1">{f.line}</p>
                    <ul
                      className="mt-5 grid gap-2.5"
                      style={{
                        borderTop: "1px solid var(--pf-soft)",
                        paddingTop: "1.1rem",
                      }}
                    >
                      {f.items.map((item) => (
                        <li key={item} className="text-[15px] flex gap-2.5">
                          <span className="pf-accent mt-0.5">▸</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </article>
                </Reveal>
              ))}
            </div>
          </section>

          {/* PROJECTS */}
          <section id="projects" className="pf-sec pt-20 scroll-mt-24">
            <SecBg>
              <ProjectsBg />
            </SecBg>
            <SectionHead
              index="03"
              title="Selected Projects"
              note="Six featured slots"
            />
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {featured.map((project, i) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  slotLabel={`No. ${String(i + 1).padStart(2, "0")} / 06`}
                  delay={(i % 3) * 110}
                />
              ))}
            </div>
          </section>

          {/* MORE BUILDS */}
          <section id="builds" className="pf-sec pt-20 scroll-mt-24">
            <SecBg>
              <BuildsBg />
            </SecBg>
            <SectionHead
              index="04"
              title="More Builds"
              note="Archive of smaller builds and contract work"
            />
            {archive.length === 0 ? (
              <p className="pf-dim">No archive builds yet.</p>
            ) : (
              <div>
                {archive.map((project, i) => (
                  <Reveal key={project.id} delay={i * 70} variant="left">
                    <article
                      className="pf-build-row grid sm:grid-cols-[64px_1fr_auto] gap-3 sm:gap-6 items-baseline py-5 px-3 -mx-3"
                      style={{
                        borderTop:
                          i === 0 ? "none" : "1px solid var(--pf-soft)",
                      }}
                    >
                      <span className="pf-mono text-sm pf-dim">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <h3 className="pf-display text-xl font-bold">
                          {project.title}{" "}
                          <span className="pf-dim font-normal text-base">
                            — {project.subtitle}
                          </span>
                        </h3>
                        <p className="pf-dim mt-1 max-w-2xl text-[15px] leading-relaxed">
                          {project.description}
                        </p>
                        {project.link ? (
                          <a
                            href={project.link}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${project.title} on GitHub`}
                            className={`pf-mono pf-github-link ${githubTier(project.link)} pf-accent underline underline-offset-4`}
                          >
                            {githubLabel(project.link)}
                          </a>
                        ) : null}
                      </div>
                      <span className="pf-chip">{project.category}</span>
                    </article>
                  </Reveal>
                ))}
              </div>
            )}
          </section>

          {/* SKILLS */}
          <section id="skills" className="pf-sec pt-20 scroll-mt-24">
            <SecBg>
              <SkillsBg />
            </SecBg>
            <SectionHead index="05" title="Technical Skills" />
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-8">
              {skillGroups.map((g, i) => (
                <Reveal key={g.category} delay={(i % 3) * 90}>
                  <h3 className="pf-mono text-xs uppercase tracking-[.2em] pf-accent">
                    {g.category}
                  </h3>
                  <ul className="pf-stagger mt-3">
                    {g.names.map((name) => (
                      <li
                        key={name}
                        className="pf-skill-row pf-display text-xl py-1.5"
                        style={{ borderBottom: "1px solid var(--pf-soft)" }}
                      >
                        {name}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              ))}
            </div>
          </section>

          {/* EXPERIENCE + EDUCATION */}
          <section id="experience" className="pf-sec pt-20 scroll-mt-24">
            <SecBg>
              <ExperienceBg />
            </SecBg>
            <SectionHead index="06" title="Experience & Education" />
            <div className="grid md:grid-cols-[1.5fr_1fr] gap-10">
              <div className="pf-timeline grid gap-10">
                {data.experience.map((e) => (
                  <Reveal key={e.id}>
                    <p className="pf-mono text-[13px] pf-accent uppercase tracking-widest">
                      {e.period}
                    </p>
                    <h3 className="pf-display text-3xl font-bold mt-1">
                      {e.title}
                      {e.org ? (
                        <span className="pf-dim text-xl font-normal">
                          {" "}
                          — {e.org}
                        </span>
                      ) : null}
                    </h3>
                    <ul className="mt-4 grid gap-2">
                      {e.bullets
                        .split("\n")
                        .filter(Boolean)
                        .map((b) => (
                          <li
                            key={b}
                            className="flex gap-2.5 text-[15px] leading-relaxed"
                          >
                            <span className="pf-accent">—</span>
                            {b}
                          </li>
                        ))}
                    </ul>
                  </Reveal>
                ))}
              </div>
              <Reveal delay={120} variant="right">
                <div className="pf-card pf-motif-card p-6">
                  <EducationMotif />
                  <h3 className="pf-mono text-xs uppercase tracking-[.2em] pf-dim">
                    Education
                  </h3>
                  <p className="pf-display text-2xl font-bold mt-2">
                    {p["educationTitle"]}
                  </p>
                  <p className="pf-dim mt-1">{p["educationNote"]}</p>
                </div>
              </Reveal>
            </div>
          </section>

          {/* CERTIFICATES */}
          <section id="certificates" className="pf-sec pt-20 scroll-mt-24">
            <SecBg>
              <CertificatesBg />
            </SecBg>
            <SectionHead
              index="07"
              title="Certificates"
              note="Real certificates, with the actual PDFs"
            />
            {data.certifications.length === 0 ? (
              <p className="pf-dim">No certificates listed yet.</p>
            ) : (
              <div className="grid md:grid-cols-2 gap-5">
                {data.certifications.map((cert, i) => (
                  <CertificateCard
                    key={cert.id}
                    cert={cert}
                    delay={(i % 2) * 130}
                  />
                ))}
              </div>
            )}
          </section>

          {/* REMARKS */}
          <section id="remarks" className="pf-sec pt-20 scroll-mt-24">
            <SecBg>
              <RemarksBg />
            </SecBg>
            <SectionHead
              index="08"
              title="Remarks"
              note="What visitors say — shown after Ahmed approves them"
            />
            {data.remarks.length === 0 ? (
              <Reveal>
                <div className="pf-card p-6 sm:p-8 text-center">
                  <p className="pf-display text-2xl font-bold">
                    No remarks yet — be the first.
                  </p>
                  <p className="pf-dim mt-2 max-w-xl mx-auto leading-relaxed">
                    Worked with Ahmed, studied with him, or reviewed his
                    projects? Leave a remark below and it will appear here once
                    he approves it.
                  </p>
                </div>
              </Reveal>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {data.remarks.map((r, i) => (
                  <Reveal
                    key={r.id}
                    delay={(i % 3) * 110}
                    variant="scale"
                    className="h-full"
                  >
                    <figure className="pf-card pf-remark-card h-full p-6 flex flex-col">
                      <span className="pf-remark-quote" aria-hidden="true">
                        “
                      </span>
                      <Stars rating={r.rating} />
                      <blockquote className="mt-2 text-[15px] leading-relaxed whitespace-pre-wrap">
                        {r.remark}
                      </blockquote>
                      <figcaption className="mt-auto pt-4">
                        <p className="pf-display font-bold">{r.name}</p>
                        {r.role ? (
                          <p className="pf-dim text-sm">{r.role}</p>
                        ) : null}
                        <p className="pf-mono text-xs pf-dim mt-1">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </p>
                      </figcaption>
                    </figure>
                  </Reveal>
                ))}
              </div>
            )}
            <Reveal delay={120}>
              <div className="pf-card p-5 sm:p-7 mt-8">
                <h3 className="pf-display text-2xl font-bold">
                  Leave a remark
                </h3>
                <p className="pf-dim mt-1 mb-5 text-[15px]">
                  Your remark is sent to Ahmed first and appears publicly only
                  after he approves it.
                </p>
                <RemarkForm />
              </div>
            </Reveal>
          </section>

          {/* CONTACT */}
          <section id="contact" className="pf-sec pt-20 scroll-mt-24">
            <SecBg>
              <ContactBg />
            </SecBg>
            <SectionHead
              index="09"
              title="Contact"
              note="Projects, internships, collaboration"
            />
            <div className="grid md:grid-cols-[1fr_1.4fr] gap-10">
              <Reveal variant="left">
                <p className="pf-display text-2xl leading-snug">
                  Have something worth building?
                </p>
                <p className="pf-dim mt-3 leading-relaxed">
                  Send a message here, or reach me directly. I read everything
                  and reply by email.
                </p>
                <div className="mt-6 grid gap-2 pf-mono text-sm">
                  <a
                    href={`mailto:${p["email"]}`}
                    className="pf-accent underline underline-offset-4 break-all"
                  >
                    {p["email"]}
                  </a>
                  <a
                    href={p["github"]}
                    target="_blank"
                    rel="noreferrer"
                    className="pf-accent underline underline-offset-4 break-all"
                  >
                    github.com/ahmedrazabuilds ↗
                  </a>
                </div>
              </Reveal>
              <Reveal delay={120} variant="right">
                <div className="pf-card p-5 sm:p-7">
                  <ContactForm />
                </div>
              </Reveal>
            </div>
          </section>

          <footer
            className="mt-24 pt-6 flex flex-wrap gap-3 items-baseline justify-between pf-mono text-[13px] pf-dim"
            style={{ borderTop: "1px solid var(--pf-soft)" }}
          >
            <span>
              © {new Date().getFullYear()} {p["name"]}
            </span>
          </footer>
        </main>
      )}
    </div>
  );
}
