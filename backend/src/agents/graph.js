import { StateGraph, START, END } from '@langchain/langgraph';
import { ResearchState } from './state.js';
import { plannerNode } from './nodes/planner.node.js';
import { webResearchNode } from './nodes/webResearch.node.js';
import { docResearchNode } from './nodes/docResearch.node.js';
import { verificationNode } from './nodes/verification.node.js';
import { reportNode } from './nodes/report.node.js';

export const plannerGraph = new StateGraph(ResearchState)
  .addNode('planner', plannerNode)
  .addEdge(START, 'planner')
  .addEdge('planner', END)
  .compile();

export const executionGraph = new StateGraph(ResearchState)
  .addNode('webResearch', webResearchNode)
  .addNode('docResearch', docResearchNode)
  .addNode('verification', verificationNode)
  .addNode('report', reportNode)
  .addEdge(START, 'webResearch')
  .addEdge(START, 'docResearch')
  .addEdge('webResearch', 'verification')
  .addEdge('docResearch', 'verification')
  .addEdge('verification', 'report')
  .addEdge('report', END)
  .compile();
