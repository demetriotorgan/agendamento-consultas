import { config } from '../config.ts';
import { AppointmentService } from '../services/appointmentService.ts';
import { GroqService } from '../services/GroqService.ts';
import { buildAppointmentGraph } from './graph.ts';

export function buildGraph() {
  const llmClient = new GroqService(config);
  const appointmentService = new AppointmentService();
  return buildAppointmentGraph(llmClient, appointmentService);
}

export const graph = async () => {
  return buildGraph();
};

export default graph;
