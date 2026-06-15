import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  buildGraph,
  extractFeatures,
  runLouvain,
  toForceGraph,
} from '../lib/graphAnalysis'
import {
  cloneKnnState,
  cloneLouvainState,
  initKnnAnimation,
  initLouvainAnimation,
  stepKnnAnimation,
  stepLouvainAnimation,
} from '../lib/communityAnimation'
import {
  cloneSearchState,
  initSearchSolver,
  stepSearchSolver,
  type SearchAlgorithm,
} from '../lib/pathDetection'
import type { ForceGraphNode, TransactionData } from '../types'
import type {
  DemoMode,
  GraphVisualState,
  KnnAnimState,
  LouvainAnimState,
  SearchSolverState,
} from '../types/animation'
import { getCommunityColor } from '../lib/communityAnimation'
import {
  buildLayoutHints,
  getLouvainSuspects,
  getRootId,
  getSearchClearedIds,
} from '../lib/graphLayout'

const MAX_MINUTES = 60

function isSearchMode(mode: DemoMode): mode is SearchAlgorithm {
  return mode === 'bfs-temporal' || mode === 'greedy-fast-chain'
}

export function useGraphDemo(data: TransactionData) {
  const [mode, setMode] = useState<DemoMode>('idle')
  const [lessonMode, setLessonMode] = useState(true)
  const [speed, setSpeed] = useState(25)
  const [isRunning, setIsRunning] = useState(false)
  const [tick, setTick] = useState(0)
  const [selectedNode, setSelectedNode] = useState<ForceGraphNode | null>(null)
  const [searchState, setSearchState] = useState<SearchSolverState | null>(null)
  const [louvainState, setLouvainState] = useState<LouvainAnimState | null>(null)
  const [knnState, setKnnState] = useState<KnnAnimState | null>(null)

  const graph = useMemo(() => buildGraph(data), [data])
  const communities = useMemo(() => runLouvain(graph), [graph])
  const features = useMemo(() => extractFeatures(data), [data])

  const searchRef = useRef(searchState)
  const louvainRef = useRef(louvainState)
  const knnRef = useRef(knnState)
  const modeRef = useRef(mode)
  const speedRef = useRef(speed)
  const animRef = useRef<number | null>(null)
  const frameCountRef = useRef(0)

  searchRef.current = searchState
  louvainRef.current = louvainState
  knnRef.current = knnState
  modeRef.current = mode
  speedRef.current = speed

  const cancelAnim = useCallback(() => {
    if (animRef.current != null) {
      cancelAnimationFrame(animRef.current)
      animRef.current = null
    }
  }, [])

  const resetAll = useCallback(() => {
    cancelAnim()
    setMode('idle')
    setSearchState(null)
    setLouvainState(null)
    setKnnState(null)
    setIsRunning(false)
    setSelectedNode(null)
    setTick((value) => value + 1)
  }, [cancelAnim])

  const startMode = useCallback(
    (nextMode: Exclude<DemoMode, 'idle'>) => {
      cancelAnim()
      setMode(nextMode)
      setSelectedNode(null)
      setIsRunning(false)

      if (isSearchMode(nextMode)) {
        setSearchState(initSearchSolver(nextMode, data, MAX_MINUTES))
        setLouvainState(null)
        setKnnState(null)
      } else if (nextMode === 'louvain') {
        setSearchState(null)
        setLouvainState(initLouvainAnimation(communities))
        setKnnState(null)
      } else {
        setSearchState(null)
        setLouvainState(null)
        setKnnState(initKnnAnimation(data))
      }

      setTick((value) => value + 1)
    },
    [cancelAnim, communities, data],
  )

  const stepCurrent = useCallback(() => {
    const currentMode = modeRef.current

    if (isSearchMode(currentMode) && searchRef.current) {
      const next = cloneSearchState(searchRef.current)
      stepSearchSolver(next, data)
      setSearchState(next)
    } else if (currentMode === 'louvain' && louvainRef.current) {
      const next = cloneLouvainState(louvainRef.current)
      stepLouvainAnimation(next)
      setLouvainState(next)
    } else if (currentMode === 'knn' && knnRef.current) {
      const next = cloneKnnState(knnRef.current)
      stepKnnAnimation(next, data)
      setKnnState(next)
    }

    setTick((value) => value + 1)
  }, [data])

  const isCurrentDone = useCallback(() => {
    const currentMode = modeRef.current
    if (isSearchMode(currentMode)) return searchRef.current?.done ?? true
    if (currentMode === 'louvain') return louvainRef.current?.done ?? true
    if (currentMode === 'knn') return knnRef.current?.done ?? true
    return true
  }, [])

  const runAll = useCallback(() => {
    if (modeRef.current === 'idle') return

    cancelAnim()
    setIsRunning(true)
    frameCountRef.current = 0

    const animate = () => {
      frameCountRef.current += 1
      const shouldStep = frameCountRef.current % Math.max(1, speedRef.current) === 0

      if (shouldStep) {
        if (isCurrentDone()) {
          setIsRunning(false)
          animRef.current = null
          return
        }

        stepCurrent()
      }

      if (!isCurrentDone()) {
        animRef.current = requestAnimationFrame(animate)
      } else {
        setIsRunning(false)
        animRef.current = null
      }
    }

    animRef.current = requestAnimationFrame(animate)
  }, [cancelAnim, isCurrentDone, stepCurrent])

  const handleStep = useCallback(() => {
    cancelAnim()
    setIsRunning(false)
    const iterations = Math.max(1, Math.floor(20 / speedRef.current))
    for (let index = 0; index < iterations; index += 1) {
      if (isCurrentDone()) break
      stepCurrent()
    }
  }, [cancelAnim, isCurrentDone, stepCurrent])

  const visualState = useMemo((): GraphVisualState => {
    const rootId = getRootId(data)
    const empty = {
      mode,
      visitedIds: new Set<string>(),
      frontierIds: new Set<string>(),
      currentNodeId: null,
      highlightLinkKeys: new Set<string>(),
      suspectedIds: new Set<string>(),
      clearedIds: new Set<string>(),
      rootId,
      separateLayout: false,
      revealedCommunities: null as Set<number> | null,
      knnHighlightedIds: new Set<string>(),
      showTestAccount: false,
      communityColors: new Map<string, string>(),
    }

    if (isSearchMode(mode) && searchState) {
      const suspectedIds = new Set(searchState.suspectedIds)
      const separateLayout = searchState.steps > 0
      const clearedIds = searchState.done
        ? getSearchClearedIds(data, suspectedIds, rootId)
        : new Set<string>()

      return {
        ...empty,
        visitedIds: new Set(searchState.visited),
        frontierIds: new Set(searchState.frontierSnapshot.map((item) => item.id)),
        currentNodeId: searchState.currentNode,
        highlightLinkKeys: new Set(searchState.activeLinkKeys),
        suspectedIds,
        clearedIds,
        separateLayout,
      }
    }

    if (mode === 'louvain' && louvainState) {
      const colors = new Map<string, string>()
      for (const [nodeId, community] of louvainState.communities) {
        if (louvainState.revealedCommunities.has(community)) {
          colors.set(nodeId, getCommunityColor(community))
        }
      }

      const { suspectedIds, clearedIds } = getLouvainSuspects(
        data,
        louvainState.communities,
        louvainState.revealedCommunities,
      )

      return {
        ...empty,
        revealedCommunities: louvainState.revealedCommunities,
        communityColors: colors,
        suspectedIds,
        clearedIds,
        separateLayout: louvainState.revealedCommunities.size > 0,
      }
    }

    if (mode === 'knn' && knnState) {
      const suspectedIds = new Set<string>()
      const clearedIds = new Set<string>()

      if (knnState.result?.label === 'Money Mule') {
        suspectedIds.add(data.testAccount.id)
        knnState.result.neighbors.forEach((neighbor) => {
          if (neighbor.knownClass === 'Money Mule') suspectedIds.add(neighbor.id)
        })
      } else if (knnState.result) {
        clearedIds.add(data.testAccount.id)
        knnState.result.neighbors.forEach((neighbor) => {
          if (neighbor.knownClass === 'Normal') clearedIds.add(neighbor.id)
        })
      }

      return {
        ...empty,
        knnHighlightedIds: new Set(knnState.highlightedIds),
        showTestAccount: knnState.showTestAccount,
        suspectedIds,
        clearedIds,
        separateLayout: knnState.result !== null,
      }
    }

    return empty
  }, [data, knnState, louvainState, mode, searchState])

  const layoutHints = useMemo(
    () =>
      buildLayoutHints(data, {
        suspectedIds: visualState.suspectedIds,
        clearedIds: visualState.clearedIds,
        separate: visualState.separateLayout,
      }),
    [data, visualState.clearedIds, visualState.separateLayout, visualState.suspectedIds],
  )

  const graphData = useMemo(
    () =>
      toForceGraph(data, communities, {
        testAccount: visualState.showTestAccount ? data.testAccount : undefined,
        classification: knnState?.result ?? undefined,
        suspectedIds: visualState.suspectedIds.size ? visualState.suspectedIds : undefined,
        activePath: searchState?.activePath,
        communityColors: visualState.communityColors,
        revealedCommunities: visualState.revealedCommunities,
        layoutHints,
      }),
    [communities, data, knnState?.result, layoutHints, searchState?.activePath, visualState],
  )

  const status = useMemo(() => {
    if (mode === 'idle') return 'idle' as const
    if (isSearchMode(mode) && searchState) {
      if (!searchState.done && searchState.steps === 0) return 'ready' as const
      return searchState.done ? ('done' as const) : ('running' as const)
    }
    if (mode === 'louvain' && louvainState) {
      return louvainState.done ? ('done' as const) : louvainState.step > 0 ? ('running' as const) : ('ready' as const)
    }
    if (mode === 'knn' && knnState) {
      return knnState.done ? ('done' as const) : knnState.step > 0 ? ('running' as const) : ('ready' as const)
    }
    return 'idle' as const
  }, [knnState, louvainState, mode, searchState])

  const message = useMemo(() => {
    if (isSearchMode(mode) && searchState) return searchState.message
    if (mode === 'louvain' && louvainState) return louvainState.message
    if (mode === 'knn' && knnState) return knnState.message
    return 'Escolha um algoritmo e pressione ▶ Resolver ou → Passo.'
  }, [knnState, louvainState, mode, searchState])

  useEffect(() => () => cancelAnim(), [cancelAnim])

  useEffect(() => {
    cancelAnim()
    setMode('idle')
    setSearchState(null)
    setLouvainState(null)
    setKnnState(null)
    setIsRunning(false)
    setSelectedNode(null)
    setTick((value) => value + 1)
  }, [cancelAnim, data])

  return {
    data,
    mode,
    lessonMode,
    speed,
    isRunning,
    tick,
    status,
    message,
    graph,
    communities,
    features,
    graphData,
    visualState,
    searchState,
    louvainState,
    knnState,
    selectedNode,
    communityCount: new Set(communities.values()).size,
    setLessonMode,
    setSpeed,
    setSelectedNode,
    startMode,
    resetAll,
    runAll,
    handleStep,
  }
}

export type GraphDemoController = ReturnType<typeof useGraphDemo>
